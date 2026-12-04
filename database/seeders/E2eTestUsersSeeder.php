<?php

namespace Database\Seeders;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Synthetic accounts used by the Playwright suite (see e2e/helpers/auth.ts).
 *
 * These are NOT real users: they exist only so browser acceptance tests can log
 * in against a disposable database. Run explicitly with:
 *
 *     php artisan db:seed --class=E2eTestUsersSeeder
 *
 * The seeder refuses to run against the application's production database and
 * against any database that is not clearly a disposable E2E/test database.
 */
class E2eTestUsersSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            $this->command?->warn('E2eTestUsersSeeder skipped: production environment.');

            return;
        }

        $database = DB::connection()->getDatabaseName();

        if (! str_contains($database, 'test')) {
            $this->command?->warn("E2eTestUsersSeeder skipped: database [{$database}] is not a disposable test database.");

            return;
        }

        $password = Hash::make('password123');

        $supervisor = User::updateOrCreate(
            ['email' => 'test-admin@academy.test'],
            [
                'name' => 'Authorized Test Admin',
                'password' => $password,
                'is_admin' => true,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $courseAdmin = User::updateOrCreate(
            ['email' => 'test-course-admin@academy.test'],
            [
                'name' => 'Course Admin User',
                'password' => $password,
                'is_admin' => true,
                'is_supervisor' => false,
                'can_manage_tools' => true,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $student = User::updateOrCreate(
            ['email' => 'test-student@academy.test'],
            [
                'name' => 'Authorized Test Student',
                'password' => $password,
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // Dedicated account for the connected student journey (see
        // e2e/student/full-journey.spec.ts). Kept separate from the shared
        // student fixture so profile/English-name state cannot leak between specs.
        $journeyStudent = User::updateOrCreate(
            ['email' => 'test-journey-student@academy.test'],
            [
                'name' => 'E2E Student Journey',
                'password' => $password,
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // Phase 01 tool specs use their own named fixtures. They are seeded with
        // the same disposable-database guarantees as the rest of the suite.
        $phase01Supervisor = User::updateOrCreate(
            ['email' => 'phase01.supervisor@academy.test'],
            [
                'name' => 'Phase 01 Supervisor',
                'password' => Hash::make('Secret123!'),
                'is_admin' => true,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $phase01Student = User::updateOrCreate(
            ['email' => 'phase01.student@academy.test'],
            [
                'name' => 'Phase 01 Student',
                'password' => $password,
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // The course admin must own exactly one course so the scoped-permission
        // tests can assert "assigned course allowed, unassigned course 403".
        $course = Course::orderBy('id')->first();

        if ($course) {
            $course->assignedAdmins()->syncWithoutDetaching([
                $courseAdmin->id => [
                    'assigned_by_admin_id' => $supervisor->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);
        }

        // One active certificate owned by the test student. Public verification
        // specs require at least one active certificate, and the student
        // certificate section is driven by the ownership link.
        Certificate::updateOrCreate(
            ['certificate_number' => 'LTO-2026-900001'],
            [
                'uuid' => 'e2e00000-0000-4000-8000-000000000001',
                'user_id' => $student->id,
                'course_id' => $course?->id,
                'numeric_sequence' => 900001,
                'issue_date' => now()->toDateString(),
                'issuance_year' => 2026,
                'student_name_arabic' => 'طالب اختبار القبول',
                'student_name_english' => 'E2E Acceptance Student',
                'course_title' => $course?->title ?? 'E2E Acceptance Course',
                'round_title' => 'E2E Acceptance Round',
                'is_historical' => false,
                'is_active' => true,
                'claim_status' => 'unclaimed',
            ]
        );

        // The tool activation provider specs require an active CAD license per
        // provider for their synthetic student.
        foreach (['autocad_licenses', 'sketchup_licenses', 'maxtree_licenses'] as $table) {
            DB::table($table)->updateOrInsert(
                ['user_id' => $phase01Student->id],
                [
                    'is_active' => true,
                    'expires_at' => now()->addDays(90)->toDateString(),
                    'notes' => 'E2E fixture',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }

        // Keep the derived seat counter in sync with the enrollment records.
        // `enrolled_count` is a denormalized column maintained by
        // EnrollmentService; a fixture/manual delete would otherwise leave it
        // stale and make invitation links look "full" while no seat is used.
        foreach (Round::query()->get() as $round) {
            $actual = RoundEnrollment::where('round_id', $round->id)
                ->where('status', 'active')
                ->count();

            if ($round->enrolled_count !== $actual) {
                $this->command?->info("Round #{$round->id}: enrolled_count {$round->enrolled_count} -> {$actual} (reconciled from records).");
                $round->forceFill(['enrolled_count' => $actual])->save();
            }
        }
        // Give the connected-journey student one active enrollment so its
        // dashboard assertions are deterministic. enrollManually is idempotent
        // for an already-active enrollment.
        $round = Round::orderBy('id')->first();

        if ($round && $course
            && ! RoundEnrollment::where('user_id', $journeyStudent->id)
                ->where('round_id', $round->id)
                ->where('status', 'active')
                ->exists()) {
            app(\App\Services\EnrollmentService::class)->enrollManually($supervisor, $round, $journeyStudent);
        }

    }
}
