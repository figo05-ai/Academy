<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

class QueueManagementController extends Controller
{
    /**
     * Ensure only Global Supervisor can manage queues and failed jobs.
     */
    protected function authorizeSupervisor(): void
    {
        $user = auth()->user();
        if (! $user || ! $user->is_active || ! $user->is_admin || ! $user->isSupervisor()) {
            abort(403, 'هذا الإجراء مقتصر حصرياً على المشرف العام للمنصة.');
        }
    }

    /**
     * List all failed queue jobs with parsed metadata.
     */
    public function index(Request $request): JsonResponse
    {
        $this->authorizeSupervisor();

        $failedJobs = DB::table('failed_jobs')
            ->latest('failed_at')
            ->get()
            ->map(function ($row) {
                $payload = json_decode($row->payload, true);
                $displayName = $payload['displayName'] ?? ($payload['data']['commandName'] ?? 'Unknown Job');

                // Extract exception first line
                $exceptionLines = explode("\n", $row->exception ?? '');
                $firstError = $exceptionLines[0] ?? 'Unknown error';

                return [
                    'id' => $row->id,
                    'uuid' => $row->uuid,
                    'connection' => $row->connection,
                    'queue' => $row->queue,
                    'name' => $displayName,
                    'exception_summary' => substr($firstError, 0, 255),
                    'exception_full' => $row->exception,
                    'failed_at' => $row->failed_at,
                ];
            });

        $pendingCount = DB::table('jobs')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'pending_jobs_count' => $pendingCount,
                'failed_jobs_count' => $failedJobs->count(),
                'failed_jobs' => $failedJobs,
            ],
        ]);
    }

    /**
     * Retry a specific failed job.
     */
    public function retry(string $id): JsonResponse
    {
        $this->authorizeSupervisor();

        $job = DB::table('failed_jobs')->where('id', $id)->orWhere('uuid', $id)->first();
        if (! $job) {
            return response()->json(['message' => 'المهمة المطلوبة غير موجودة في سجل المهام الفاشلة.'], 404);
        }

        Artisan::call('queue:retry', ['id' => [(string) $job->id]]);

        AuditLog::record(
            auth()->user(),
            'queue_job_retried',
            auth()->user(),
            ['job_id' => $job->id, 'uuid' => $job->uuid],
            ['status' => 'queued_for_retry']
        );

        return response()->json([
            'success' => true,
            'message' => "تمت إعادة إدراج المهمة [#{$job->id}] في طابور المعالجة بنجاح.",
        ]);
    }

    /**
     * Retry all failed jobs.
     */
    public function retryAll(): JsonResponse
    {
        $this->authorizeSupervisor();

        $count = DB::table('failed_jobs')->count();
        if ($count === 0) {
            return response()->json(['message' => 'لا توجد مهام فاشلة لإعادة المحاولة.'], 200);
        }

        Artisan::call('queue:retry', ['id' => ['all']]);

        AuditLog::record(
            auth()->user(),
            'queue_all_jobs_retried',
            auth()->user(),
            ['count' => $count],
            ['status' => 'all_queued_for_retry']
        );

        return response()->json([
            'success' => true,
            'message' => "تمت إعادة جدولة جميع المهام الفاشلة ({$count} مهمة) بنجاح.",
        ]);
    }

    /**
     * Forget / delete a specific failed job.
     */
    public function forget(string $id): JsonResponse
    {
        $this->authorizeSupervisor();

        $job = DB::table('failed_jobs')->where('id', $id)->orWhere('uuid', $id)->first();
        if (! $job) {
            return response()->json(['message' => 'المهمة المطلوبة غير موجودة.'], 404);
        }

        DB::table('failed_jobs')->where('id', $job->id)->delete();
        try {
            Artisan::call('queue:forget', ['id' => (string) $job->id]);
        } catch (\Throwable) {
            // ignore if queue provider already synced
        }

        AuditLog::record(
            auth()->user(),
            'queue_job_forgotten',
            auth()->user(),
            ['job_id' => $job->id, 'uuid' => $job->uuid],
            ['status' => 'deleted']
        );

        return response()->json([
            'success' => true,
            'message' => "تم حذف المهمة الفاشلة [#{$job->id}] بنجاح.",
        ]);
    }

    /**
     * Flush all failed jobs.
     */
    public function flush(): JsonResponse
    {
        $this->authorizeSupervisor();

        $count = DB::table('failed_jobs')->count();
        DB::table('failed_jobs')->delete();
        try {
            Artisan::call('queue:flush');
        } catch (\Throwable) {
            // ignore
        }

        AuditLog::record(
            auth()->user(),
            'queue_flush_all',
            auth()->user(),
            ['count_deleted' => $count],
            ['status' => 'flushed']
        );

        return response()->json([
            'success' => true,
            'message' => "تم تفريغ وحذف جميع المهام الفاشلة ({$count} مهمة) بنجاح.",
        ]);
    }
}
