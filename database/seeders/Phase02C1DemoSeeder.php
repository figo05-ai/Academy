<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\RoundProjectRequirement;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class Phase02C1DemoSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Settings
        Setting::updateOrCreate(['id' => 1], [
            'master_drive_link' => 'https://drive.google.com/drive/folders/demo',
            'sketchup_link' => 'https://academy.test/sketchup',
            'max_link' => 'https://academy.test/max',
            'autocad_link' => 'https://academy.test/autocad',
            'manual_link' => 'https://academy.test/manual',
            'landscape_link' => 'https://academy.test/landscape',
        ]);

        $upsertDemoUser = function (string $email, array $attributes): User {
            $user = User::firstOrNew(['email' => $email]);
            $user->forceFill($attributes)->save();

            return $user;
        };

        // 2. Supervisor Admin
        $supervisor = $upsertDemoUser('admin@academy.com', [
            'name' => 'م. إسلام الشاعر (المشرف العام)',
            'password' => Hash::make('password123'),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);

        // 3. Course Admin
        $courseAdmin = $upsertDemoUser('courseadmin@academy.com', [
            'name' => 'م. أحمد سليم (مدير كورس)',
            'password' => Hash::make('password123'),
            'is_admin' => true,
            'is_supervisor' => false,
            'can_manage_tools' => false,
            'is_active' => true,
        ]);

        // 4. Student
        $student = $upsertDemoUser('student@academy.com', [
            'name' => 'سارة محمود (طالبة متدربة)',
            'password' => Hash::make('password123'),
            'is_admin' => false,
            'is_supervisor' => false,
            'can_manage_tools' => false,
            'is_active' => true,
        ]);

        // Additional dummy students for enrollment rosters
        $studentsList = [];
        for ($i = 1; $i <= 8; $i++) {
            $studentsList[] = $upsertDemoUser("student{$i}@academy.com", [
                'name' => "متدرب تجريبي #{$i}",
                'password' => Hash::make('password123'),
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
            ]);
        }

        // 5. Course
        $course = Course::updateOrCreate(['title' => 'دبلومة تنسيق المواقع والتصميم التنفيذي المتكامل'], [
            'description' => 'البرنامج الاحترافي المتكامل لإعداد مهندسي المكتب الفني وتنسيق المواقع والمخططات التنفيذية واللقطات ثلاثية الأبعاد.',
            'price' => 3500,
            'image_path' => 'courses/landscape-demo.webp',
        ]);

        // Assign courseAdmin to course
        $course->assignedAdmins()->syncWithoutDetaching([
            $courseAdmin->id => [
                'assigned_by_admin_id' => $supervisor->id,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        // 6. Round 1: Active
        $activeRound = Round::updateOrCreate([
            'course_id' => $course->id,
            'round_number' => 1,
        ], [
            'title' => 'الدفعة الأولى المكثفة - ربيع 2026',
            'type' => 'online',
            'capacity' => 30,
            'status' => 'active',
            'start_date' => now()->subDays(10)->setTime(18, 0),
            'end_date' => now()->addDays(20)->setTime(23, 59),
            'is_project_required' => true,
            'created_by_admin_id' => $supervisor->id,
        ]);

        RoundProjectRequirement::updateOrCreate(['round_id' => $activeRound->id], [
            'title' => 'مشروع التخرج النهائي: تصميم وتنسيق فيلا سكنية متكاملة',
            'description' => 'إعداد المخططات التنفيذية الكاملة وحصر الكميات وتقديم اللقطات المنظورية بجودة 4K.',
            'required_images_count' => 4,
            'max_optional_images_count' => 6,
            'max_resubmissions' => 2,
            'grace_period_ends_at' => now()->addDays(30)->setTime(23, 59),
            'submissions_open_at' => $activeRound->start_date,
            'submissions_close_at' => $activeRound->end_date,
        ]);

        // 7. Round 2: Draft
        $draftRound = Round::updateOrCreate([
            'course_id' => $course->id,
            'round_number' => 2,
        ], [
            'title' => 'الدفعة الثانية (الحجز المسبق) - صيف 2026',
            'type' => 'online',
            'capacity' => 25,
            'status' => 'draft',
            'start_date' => now()->addDays(15)->setTime(19, 0),
            'end_date' => now()->addDays(45)->setTime(23, 59),
            'is_project_required' => true,
            'created_by_admin_id' => $supervisor->id,
        ]);

        RoundProjectRequirement::updateOrCreate(['round_id' => $draftRound->id], [
            'title' => 'مشروع التخرج: تصميم منتجع سياحي فاخر',
            'description' => 'تقديم المخططات والمناظير البيئية للمشروع.',
            'required_images_count' => 5,
            'max_optional_images_count' => 5,
            'max_resubmissions' => 2,
            'grace_period_ends_at' => now()->addDays(55)->setTime(23, 59),
            'submissions_open_at' => $draftRound->start_date,
            'submissions_close_at' => $draftRound->end_date,
        ]);

        // 8. Invitation Links
        $activeToken = 'ltoa-demo-spring-2026-invitation-token';
        RoundInvitationLink::updateOrCreate([
            'round_id' => $activeRound->id,
            'name' => 'رابط المتدربين المسجلين - خصم الانضمام المبكر',
        ], [
            'token_hash' => hash('sha256', $activeToken),
            'max_uses' => 20,
            'used_count' => 5,
            'expires_at' => now()->addDays(10)->setTime(23, 59),
            'is_revoked' => false,
            'is_suspended' => false,
            'created_by_admin_id' => $supervisor->id,
        ]);

        $draftToken = 'ltoa-demo-summer-2026-draft-token';
        RoundInvitationLink::updateOrCreate([
            'round_id' => $draftRound->id,
            'name' => 'رابط الحجز المسبق لدفعة الصيف',
        ], [
            'token_hash' => hash('sha256', $draftToken),
            'max_uses' => 15,
            'used_count' => 2,
            'expires_at' => now()->addDays(14)->setTime(23, 59),
            'is_revoked' => false,
            'is_suspended' => false,
            'created_by_admin_id' => $supervisor->id,
        ]);

        // 9. Enroll student in Active round & Draft round
        RoundEnrollment::updateOrCreate([
            'round_id' => $activeRound->id,
            'user_id' => $student->id,
        ], [
            'enrollment_type' => 'link',
            'status' => 'active',
            'enrolled_at' => now()->subDays(5),
        ]);

        RoundEnrollment::updateOrCreate([
            'round_id' => $draftRound->id,
            'user_id' => $student->id,
        ], [
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $supervisor->id,
            'status' => 'active',
            'enrolled_at' => now()->subDay(),
        ]);

        // Attach other dummy students to active round
        foreach (array_slice($studentsList, 0, 4) as $s) {
            RoundEnrollment::updateOrCreate([
                'round_id' => $activeRound->id,
                'user_id' => $s->id,
            ], [
                'enrollment_type' => 'link',
                'status' => 'active',
                'enrolled_at' => now()->subDays(3),
            ]);
        }

        // Update counts
        $activeRound->update(['enrolled_count' => 5]);
        $draftRound->update(['enrolled_count' => 1]);

        // Connect student to course pivot as active
        $student->courses()->syncWithoutDetaching([
            $course->id => ['status' => 'active'],
        ]);
    }
}
