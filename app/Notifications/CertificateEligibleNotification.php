<?php

namespace App\Notifications;

use App\Models\CertificateRequest;
use Illuminate\Notifications\Notification;

class CertificateEligibleNotification extends Notification
{
    public function __construct(
        public CertificateRequest $certificateRequest
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Stable per-student-per-course key; the notifications table enforces it with
     * a unique index so a repeated approval can never create a second row.
     */
    public function dedupeKey(): string
    {
        return sprintf(
            'certificate_eligible:%d:%d',
            $this->certificateRequest->user_id,
            $this->certificateRequest->round->course_id
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $courseTitle = $this->certificateRequest->round?->course?->title
            ?? $this->certificateRequest->round?->course_title
            ?? 'الدورة التدريبية';

        return [
            'title' => 'تهانينا! شهادتك مستحقة للاستلام',
            'message' => "تهانينا! لقد أتممت دورة {$courseTitle} بنجاح، وأصبحت شهادتك مستحقة للاستلام. يمكنك الآن استلام شهادتك من قسم الشهادات.",
            'url' => '/certificates/claim',
            'course_uuid' => $this->certificateRequest->round?->course?->uuid,
            'course_title' => $courseTitle,
            'certificate_request_uuid' => $this->certificateRequest->uuid,
            'created_at' => now()->toIso8601String(),
        ];
    }
}
