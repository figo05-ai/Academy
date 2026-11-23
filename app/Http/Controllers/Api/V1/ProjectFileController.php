<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\ProjectSubmissionFile;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class ProjectFileController extends Controller
{
    /**
     * Stream or download a project asset file securely.
     * Never exposes private storage paths or S3 credentials.
     */
    public function view(Request $request, string $fileUuid): Response
    {
        $file = ProjectSubmissionFile::where('uuid', $fileUuid)->firstOrFail();

        // 1. If approved for public exhibition, allow view
        if ($file->is_approved_for_public) {
            return $this->respondWithFile($file);
        }

        // 2. Otherwise require authentication
        $user = $request->user() ?? auth('sanctum')->user();
        if (! $user) {
            abort(401, 'Authentication required to view this project asset.');
        }

        $submission = $file->revision?->submission;
        if (! $submission) {
            abort(404, 'Associated project submission could not be found.');
        }

        // 3. Allow if user is course admin or owner student
        $isCourseAdmin = $user->is_admin && $user->canManageCourse($submission->round->course_id);
        $isOwner = ($user->id === $submission->user_id);

        if (! $isCourseAdmin && ! $isOwner) {
            abort(403, 'Unauthorized access to project asset.');
        }

        return $this->respondWithFile($file);
    }

    protected function respondWithFile(ProjectSubmissionFile $file): Response
    {
        $disk = Storage::disk($file->storage_disk);

        if (! $disk->exists($file->storage_path)) {
            abort(404, 'File not found in storage.');
        }

        return $disk->response($file->storage_path, $file->original_filename, [
            'Content-Type' => $file->mime_type,
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }
}
