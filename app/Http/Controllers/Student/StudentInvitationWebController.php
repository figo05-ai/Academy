<?php

namespace App\Http\Controllers\Student;

use App\Services\EnrollmentService;
use Exception;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class StudentInvitationWebController extends Controller
{
    public function __construct(
        protected EnrollmentService $enrollmentService
    ) {}

    /**
     * Display the invitation link landing page.
     */
    public function show(Request $request, string $token): View
    {
        $user = $request->user();
        $error = null;
        $info = null;

        try {
            $info = $this->enrollmentService->getInvitationInfo($token, $user);
        } catch (ValidationException $e) {
            $error = $e->validator->errors()->first();
        } catch (Exception $e) {
            $error = $e->getMessage();
        }

        return view('student.invitation', [
            'token' => $token,
            'info' => $info,
            'error' => $error,
            'user' => $user,
        ]);
    }

    /**
     * Process student self-enrollment via invitation link.
     */
    public function enroll(Request $request, string $token): RedirectResponse
    {
        $user = $request->user();

        if (! $user) {
            session(['url.intended' => route('invitations.web.show', $token)]);

            return redirect()->route('login')
                ->with('info', 'يرجى تسجيل الدخول أو إنشاء حساب جديد لتأكيد اشتراكك في الدورة.');
        }

        try {
            $enrollment = $this->enrollmentService->enrollViaLink($user, $token);
            $round = $enrollment->round;

            if ($round->isDraft()) {
                $message = 'تم تأكيد حجز مقعدك بنجاح في الدورة! (ملاحظة: الدورة قيد الإعداد حالياً، وستتاح المحاضرات فور انطلاقها رسمياً).';
            } else {
                $message = 'تهانينا! تم اشتراكك وتفعيل مقعدك في الدورة التدريبية بنجاح.';
            }

            return redirect()->route('user.dashboard')->with('success', $message);
        } catch (ValidationException $e) {
            $firstError = $e->validator->errors()->first();

            return back()->with('error', $firstError);
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
