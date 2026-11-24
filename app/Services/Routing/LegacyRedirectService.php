<?php

namespace App\Services\Routing;

use App\Models\Course;
use App\Models\Round;
use App\Models\StudentProjectSubmission;
use Illuminate\Support\Str;

class LegacyRedirectService
{
    /**
     * Build an absolute frontend URL pointing to Next.js.
     */
    public static function frontendUrl(string $path = '', array $query = []): string
    {
        $base = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        $url = $path ? $base . '/' . ltrim($path, '/') : $base;

        if (! empty($query)) {
            $queryString = http_build_query($query);
            $url .= (str_contains($url, '?') ? '&' : '?') . $queryString;
        }

        return $url;
    }

    /**
     * Resolve a course to its UUID without ever exposing internal numeric IDs.
     */
    public static function resolveCourseUuid(mixed $course): ?string
    {
        if ($course instanceof Course) {
            return $course->uuid;
        }

        if (is_string($course) && Str::isUuid($course)) {
            $exists = Course::where('uuid', $course)->exists();
            return $exists ? $course : null;
        }

        if (is_numeric($course)) {
            $model = Course::find((int) $course);
            return $model?->uuid;
        }

        if (is_string($course) && ! empty($course)) {
            $model = Course::where('uuid', $course)->first();
            return $model?->uuid;
        }

        return null;
    }

    /**
     * Resolve a round to its UUID without ever exposing internal numeric IDs.
     */
    public static function resolveRoundUuid(mixed $round): ?string
    {
        if ($round instanceof Round) {
            return $round->uuid;
        }

        if (is_string($round) && Str::isUuid($round)) {
            $exists = Round::where('uuid', $round)->exists();
            return $exists ? $round : null;
        }

        if (is_numeric($round)) {
            $model = Round::find((int) $round);
            return $model?->uuid;
        }

        if (is_string($round) && ! empty($round)) {
            $model = Round::where('uuid', $round)->first();
            return $model?->uuid;
        }

        return null;
    }

    /**
     * Resolve a student project submission to its UUID without exposing internal numeric IDs.
     */
    public static function resolveProjectUuid(mixed $project): ?string
    {
        if ($project instanceof StudentProjectSubmission) {
            return $project->uuid;
        }

        if (is_string($project) && Str::isUuid($project)) {
            $exists = StudentProjectSubmission::where('uuid', $project)->exists();
            return $exists ? $project : null;
        }

        if (is_numeric($project)) {
            $model = StudentProjectSubmission::find((int) $project);
            return $model?->uuid;
        }

        if (is_string($project) && ! empty($project)) {
            $model = StudentProjectSubmission::where('uuid', $project)->first();
            return $model?->uuid;
        }

        return null;
    }
}
