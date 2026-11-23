<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\StoreCertificateTemplateRequest;
use App\Http\Resources\V1\CertificateTemplateResource;
use App\Models\CertificateTemplate;
use App\Models\Course;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CertificateTemplateController extends Controller
{
    /**
     * List all templates for a course.
     */
    public function index(Course $course): AnonymousResourceCollection
    {
        if (! auth()->user()->canManageCourse($course->id)) {
            abort(403, 'Unauthorized access to course.');
        }

        $templates = $course->certificateTemplates()->latest()->get();

        return CertificateTemplateResource::collection($templates);
    }

    /**
     * Store and upload a new PDF template for a course.
     */
    public function store(StoreCertificateTemplateRequest $request, Course $course): JsonResponse
    {
        if (! auth()->user()->canManageCourse($course->id)) {
            abort(403, 'Unauthorized access to course.');
        }

        try {
            $pdfFile = $request->file('template_pdf');
            $storageDisk = config('academy.certificates.default_storage_disk', 'contabo_s3');
            $templateUuid = (string) Str::uuid();

            $storagePath = "templates/{$course->uuid}/{$templateUuid}.pdf";
            Storage::disk($storageDisk)->put($storagePath, file_get_contents($pdfFile->getRealPath()));

            $template = CertificateTemplate::create([
                'course_id' => $course->id,
                'name' => $request->validated('name'),
                'version' => $request->validated('version', '1.0'),
                'view_path' => 'certificates.templates.standard',
                'layout_config' => $request->validated('layout_config'),
                'uploaded_template_path' => $storagePath,
                'storage_disk' => $storageDisk,
                'is_active' => $request->validated('is_active', true),
                'created_by_admin_id' => $request->user()->id,
            ]);

            // Set as default template for course if no default exists
            if (! $course->default_certificate_template_id) {
                $course->update(['default_certificate_template_id' => $template->id]);
            }

            return (new CertificateTemplateResource($template))->response()->setStatusCode(201);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Show template details.
     */
    public function show(CertificateTemplate $template): CertificateTemplateResource
    {
        if ($template->course_id && ! auth()->user()->canManageCourse($template->course_id)) {
            abort(403, 'Unauthorized access to course.');
        }

        return new CertificateTemplateResource($template);
    }

    /**
     * Set a template as the default template for the course.
     */
    public function setDefault(Course $course, CertificateTemplate $template): JsonResponse
    {
        if (! auth()->user()->canManageCourse($course->id)) {
            abort(403, 'Unauthorized access to course.');
        }

        if ($template->course_id !== $course->id) {
            abort(422, 'Template does not belong to this course.');
        }

        $course->update(['default_certificate_template_id' => $template->id]);

        return response()->json([
            'message' => 'Default certificate template updated successfully.',
            'default_template_uuid' => $template->uuid,
        ], 200);
    }
}
