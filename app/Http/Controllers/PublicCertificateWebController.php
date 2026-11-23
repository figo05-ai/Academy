<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use Illuminate\Routing\Controller;
use Illuminate\View\View;

class PublicCertificateWebController extends Controller
{
    /**
     * Display the public certificate verification web page.
     */
    public function show(string $uuid): View
    {
        $certificate = Certificate::where('uuid', $uuid)
            ->with(['course', 'round'])
            ->first();

        $isValid = $certificate && $certificate->is_active;

        return view('certificates.verify', [
            'certificate' => $certificate,
            'isValid' => $isValid,
            'uuid' => $uuid,
        ]);
    }
}
