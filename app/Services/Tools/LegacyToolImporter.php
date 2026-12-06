<?php

namespace App\Services\Tools;

use App\Models\Tool;
use App\Models\ToolActivationConfig;
use App\Models\ToolVersion;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LegacyToolImporter
{
    public function import(bool $dryRun = false): array
    {
        $payload = $this->payload();
        $summary = [];

        foreach ($payload as $toolData) {
            $existingTool = Tool::where('slug', $toolData['tool']['slug'])
                ->orWhere('legacy_key', $toolData['tool']['legacy_key'])->first();

            if ($existingTool) {
                $summary[] = ['slug' => $toolData['tool']['slug'], 'status' => 'preserved', 'tool_id' => $existingTool->id];
                continue;
            }

            if ($dryRun) {
                $summary[] = ['slug' => $toolData['tool']['slug'], 'status' => 'would_import'];
                continue;
            }

            DB::transaction(function () use ($toolData, &$summary) {
                $tool = Tool::create($toolData['tool']);
                foreach ($toolData['versions'] as $version) {
                    $tool->versions()->create($version);
                }
                foreach (['specifications', 'features', 'installationSteps', 'faqs', 'contentSections'] as $relation) {
                    foreach ($toolData[$relation] as $row) {
                        $tool->{$relation}()->create($row);
                    }
                }
                $tool->activationConfig()->create($toolData['activation']);
                $summary[] = ['slug' => $tool->slug, 'status' => 'imported', 'tool_id' => $tool->id];
            });
        }

        return $summary;
    }

    private function payload(): array
    {
        $adminId = User::where('is_admin', true)->orderBy('id')->value('id');
        $common = [
            'status' => 'published', 'is_visible' => true, 'is_download_public' => true,
            'published_at' => Carbon::now(), 'created_by_id' => $adminId, 'updated_by_id' => $adminId,
        ];

        return [
            [
                'tool' => [
                    ...$common, 'slug' => 'autocad', 'legacy_key' => 'autocad', 'name_ar' => 'أدوات الأوتوكاد', 'name_en' => 'AutoCAD Tools',
                    'category' => 'AutoCAD', 'badge' => 'Autodesk AutoCAD Plugin', 'display_order' => 1,
                    'short_description_ar' => 'مكتبة وأدوات المكتب الفني لبرنامج Autodesk AutoCAD: حصر وتوصيف النباتات، إدراج البلوكات الهندسية، إدارة جداول الكميات، ومقاييس الهاتش الذكية ومكتبة أوامر LISP المتكاملة.',
                    'short_description_en' => 'Technical Office toolbox for Autodesk AutoCAD: planting quantities, approved blocks, schedules, smart hatches and a central LISP command library.',
                    'description_ar' => 'حزمة برمجية متطورة تم تطويرها خصيصاً لمهندسي المكتب الفني وتصميم اللآندسكيب العاملين على بيئة Autodesk AutoCAD الكاملة. توفر الأداة أتمتة شاملة لعمليات حصر كميات النباتات وعناصر الفرش، إدراج البلوكات الديناميكية المعتمدة، وضبط مقاييس الهاتش، إلى جانب مكتبة LISP مركزية يتم استدعاؤها بأمر واحد لتسريع الإنتاجية وتقليل الأخطاء البشرية في المخططات التنفيذية.',
                    'description_en' => 'A production-focused AutoCAD add-in for landscape technical offices, combining planting takeoffs, approved dynamic blocks, smart hatch scales, schedules and a centralized LISP command library.',
                    'instructions_ar' => 'أغلق برنامج AutoCAD، شغّل المثبت المعتمد، ثم افتح AutoCAD واكتب الأمر MOT أو MOTLOGIN للبدء.',
                    'instructions_en' => 'Close AutoCAD, run the approved installer, then open AutoCAD and use MOT or MOTLOGIN.',
                    'icon_bg' => 'rgba(235, 78, 61, 0.12)', 'icon_color' => '#c73024', 'display_order' => 1,
                ],
                'versions' => [[
                    'version_number' => 'v3.2.1', 'release_date' => '2026-10-29', 'release_notes' => 'الإصدار المعتمد الحالي.',
                    'supported_os' => 'Windows 64-bit', 'compatible_versions' => 'AutoCAD 2020 – 2027', 'architecture' => '64-bit',
                    'installer_filename' => 'Maktabat_Office_Setup_3.2.1_Licensed.exe', 'installer_path' => 'Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe',
                    'installer_disk' => 'public', 'file_size' => $this->size('Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe', 'public'),
                    'checksum_sha256' => $this->checksum('Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe', 'public'),
                    'is_download_available' => true, 'status' => 'published', 'is_current' => true,
                ]],
                'specifications' => [
                    ['label_ar' => 'الإصدار الحالي', 'value_ar' => 'v3.2.1', 'direction' => 'ltr', 'display_order' => 0],
                    ['label_ar' => 'نظام التشغيل', 'value_ar' => 'Windows 64-bit', 'direction' => 'ltr', 'display_order' => 1],
                    ['label_ar' => 'إصدارات AutoCAD', 'value_ar' => 'AutoCAD 2020 – 2027', 'direction' => 'ltr', 'display_order' => 2],
                    ['label_ar' => 'حجم ملف التثبيت', 'value_ar' => '22.8 MB', 'direction' => 'ltr', 'display_order' => 3],
                    ['label_ar' => 'صيغة الحزمة', 'value_ar' => 'Windows Executable (.exe)', 'display_order' => 4],
                    ['label_ar' => 'أمر التشغيل', 'value_ar' => 'MOT / MOTLOGIN', 'direction' => 'ltr', 'display_order' => 5],
                ],
                'features' => $this->features([
                    'حصر وتوصيف نباتات ومسطحات اللآندسكيب بدقة فائقة وتصدير جداول الكميات',
                    'إدراج البلوكات الهندسية والرموز التنفيذية المعتمدة تلقائياً في المخطط',
                    'أدوات الهاتش ومكتبة أوامر LISP المتطورة لتسريع الرسم الفني والمراجعة',
                    'أمر التشغيل السريع الموحد داخل البرنامج: MOT أو MOTLOGIN',
                    'حماية وترخيص مستقل يدعم ربط الجهاز والتحقق الفوري الآمن',
                ]),
                'installationSteps' => $this->steps([
                    ['إغلاق برنامج AutoCAD', 'تأكد من إغلاق برنامج Autodesk AutoCAD وجميع برامج التصميم التابعة له قبل بدء عملية التثبيت.'],
                    ['تشغيل ملف التثبيت', 'قم بتحميل وتشغيل ملف Maktabat_Office_Setup_3.2.1_Licensed.exe واتبع تعليمات معالج التثبيت.'],
                    ['فتح البرنامج وكتابة أمر التشغيل', 'افتح برنامج AutoCAD واكتب في شريط الأوامر (Command Line) الأمر MOT أو MOTLOGIN واضغط Enter.'],
                    ['تسجيل الدخول والربط', 'سجّل دخولك بحساب الأكاديمية لتفويض الجهاز وتشغيل المكتبة فوراً.'],
                    ['إغلاق البرنامج وتأكيد التثبيت', 'أغلق برنامج AutoCAD، شغّل المثبت المعتمد، ثم افتح AutoCAD واكتب الأمر MOT أو MOTLOGIN للبدء.'],
                ]),
                'faqs' => [],
                'contentSections' => [],
                'activation' => $this->activation('autocad', false, true, true),
            ],
            [
                'tool' => [
                    ...$common, 'slug' => 'sketchup', 'legacy_key' => 'sketchup', 'name_ar' => 'أدوات سكيتش أب', 'name_en' => 'SketchUp Tools',
                    'category' => 'SketchUp', 'badge' => 'SketchUp Extension', 'display_order' => 2,
                    'short_description_ar' => 'إضافة احترافية لمهندسي اللآندسكيب داخل SketchUp لتسريع النمذجة وتنظيم عناصر المشروع وإدارة المكتبة الهندسية.',
                    'short_description_en' => 'Professional landscape modeling extension for SketchUp with project organization and engineering library tools.',
                    'description_ar' => 'إضافة متكاملة لمكتب SketchUp تم تطويرها لمساعدة مهندسي اللآندسكيب على بناء وتنظيم نماذج المشاريع بسرعة ودقة، مع ربط مباشر بحساب الأكاديمية وتفويض الجهاز.',
                    'description_en' => 'A complete SketchUp extension that helps landscape engineers build and organize project models faster and more accurately, with direct Academy account and device authorization.',
                    'instructions_ar' => 'ثبّت إضافة SketchUp، افتح البرنامج، ثم سجّل الدخول ووافق على ربط الجهاز من صفحة الأكاديمية.',
                    'instructions_en' => 'Install the SketchUp extension, open SketchUp, then sign in and approve the device from the Academy page.',
                    'icon_bg' => 'rgba(35, 147, 113, 0.12)', 'icon_color' => '#154a30', 'display_order' => 2,
                ],
                'versions' => [[
                    'version_number' => 'v0.6.7', 'release_date' => '2026-10-18', 'release_notes' => 'الإصدار المعتمد الحالي.',
                    'supported_os' => 'Windows / macOS', 'compatible_versions' => 'SketchUp 2020+', 'architecture' => '64-bit',
                    'installer_filename' => 'Technical_Office_Tools_v0.6.7.rbz.zip', 'installer_path' => 'sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip',
                    'installer_disk' => 'public', 'file_size' => $this->size('sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip', 'public'),
                    'checksum_sha256' => $this->checksum('sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip', 'public'),
                    'is_download_available' => true, 'status' => 'published', 'is_current' => true,
                ]],
                'specifications' => [
                    ['label_ar' => 'الإصدار الحالي', 'value_ar' => 'v0.6.7', 'direction' => 'ltr', 'display_order' => 0],
                    ['label_ar' => 'نظام التشغيل', 'value_ar' => 'Windows / macOS', 'direction' => 'ltr', 'display_order' => 1],
                    ['label_ar' => 'إصدارات SketchUp', 'value_ar' => 'SketchUp 2020+', 'direction' => 'ltr', 'display_order' => 2],
                    ['label_ar' => 'صيغة الحزمة', 'value_ar' => 'SketchUp Extension (.rbz)', 'display_order' => 3],
                ],
                'features' => $this->features([
                    'أدوات نمذجة وتنظيم مخصصة لمشاريع اللآندسكيب',
                    'تسريع إدراج العناصر الهندسية وإدارة طبقات المشروع',
                    'تكامل مباشر مع حساب الأكاديمية وتفويض الجهاز',
                ]),
                'installationSteps' => $this->steps([
                    ['تثبيت إضافة SketchUp', 'افتح SketchUp ثم Extension Manager وثبّت حزمة RBZ المعتمدة.'],
                    ['تسجيل الدخول', 'سجّل الدخول بحساب الأكاديمية من داخل الإضافة.'],
                    ['تفويض الجهاز', 'أكمل خطوة تفويض الجهاز من صفحة الأكاديمية.'],
                ]),
                'faqs' => [],
                'contentSections' => [],
                'activation' => $this->activation('sketchup', false, true, true),
            ],
            [
                'tool' => [
                    ...$common, 'slug' => 'maxtree', 'legacy_key' => 'maxtree', 'name_ar' => 'أدوات الماكس تري', 'name_en' => 'Maxtree Tools',
                    'category' => '3ds Max', 'badge' => 'Maxtree Library', 'display_order' => 3,
                    'short_description_ar' => 'مكتبة بلوكات ونباتات وأشجار Maxtree ثلاثية الأبعاد جاهزة للاستخدام داخل 3ds Max مع خامات كاملة وتوافق مع محركات الريندر.',
                    'short_description_en' => 'A ready-to-use Maxtree 3D plant and tree library for 3ds Max with full materials and renderer compatibility.',
                    'description_ar' => 'مكتبة بلوكات ونباتات وأشجار وعناصر اللآندسكيب ثلاثية الأبعاد بدقة واقعية مذهلة. تمكنك الأداة من معاينة البلوكات بكامل خاماتها وإدراجها الفوري داخل المشهد مع ضبط مقاييس الواقعية وتوافقية محركات الريندر (V-Ray / Corona).',
                    'description_en' => 'A realistic 3D Maxtree library for landscape plants, trees and assets, with full material previews, instant scene insertion and V-Ray / Corona compatibility.',
                    'instructions_ar' => 'مثبت Windows مستقل لنظام 64-bit، يقوم بالتثبيت والدمج التلقائي مع شريط أدوات Autodesk 3ds Max.',
                    'instructions_en' => 'Standalone 64-bit Windows installer that integrates with the Autodesk 3ds Max toolbar.',
                    'icon_bg' => 'rgba(35, 147, 113, 0.12)', 'icon_color' => '#154a30', 'display_order' => 3,
                ],
                'versions' => [[
                    'version_number' => 'v3.3.1', 'release_date' => '2026-10-09', 'release_notes' => 'الإصدار المعتمد الحالي.',
                    'supported_os' => 'Windows 64-bit', 'compatible_versions' => '3ds Max 2020 – 2027', 'architecture' => '64-bit',
                    'installer_filename' => 'Maxtree_Setup_3.3.1_x64.exe', 'installer_path' => 'maxtree/releases/Maxtree_Setup_3.3.1_x64.exe',
                    'installer_disk' => 'public', 'file_size' => $this->size('maxtree/releases/Maxtree_Setup_3.3.1_x64.exe', 'public'),
                    'checksum_sha256' => $this->checksum('maxtree/releases/Maxtree_Setup_3.3.1_x64.exe', 'public'),
                    'is_download_available' => true, 'status' => 'published', 'is_current' => true,
                ]],
                'specifications' => [
                    ['label_ar' => 'الإصدار الحالي', 'value_ar' => 'v3.3.1', 'direction' => 'ltr', 'display_order' => 0],
                    ['label_ar' => 'نظام التشغيل', 'value_ar' => 'Windows 64-bit', 'direction' => 'ltr', 'display_order' => 1],
                    ['label_ar' => 'إصدارات 3ds Max', 'value_ar' => '3ds Max 2020 – 2027', 'direction' => 'ltr', 'display_order' => 2],
                    ['label_ar' => 'حجم ملف التثبيت', 'value_ar' => '2.5 MB', 'direction' => 'ltr', 'display_order' => 3],
                    ['label_ar' => 'صيغة الحزمة', 'value_ar' => 'Windows Executable (.exe)', 'display_order' => 4],
                    ['label_ar' => 'محركات الريندر', 'value_ar' => 'V-Ray / Corona Compatible', 'display_order' => 5],
                ],
                'features' => $this->features([
                    'استعراض وإدارة مكتبة بلوكات ونباتات وأشجار Maxtree الضخمة',
                    'إدراج فوري للمجسمات ثلاثية الأبعاد مع خاماتها الكاملة في المشهد',
                    'توزيع ونشر نباتات اللآندسكيب تلقائياً وتجهيز المشاهد الهندسية للريندر',
                    'مثبت متكامل متوافق مع كافة الإصدارات الحديثة لبرنامج 3ds Max',
                    'تكامل سريع وسلس مع محركات الريندر العالمية V-Ray و Corona',
                ]),
                'installationSteps' => $this->steps([
                    ['إغلاق برنامج 3ds Max', 'أغلق برنامج Autodesk 3ds Max بالكامل قبل تشغيل معالج التثبيت.'],
                    ['تشغيل المثبت', 'قم بتحميل وتشغيل ملف Maxtree_Setup_3.3.1_x64.exe وحدد إصدار 3ds Max المثبت على جهازك.'],
                    ['فتح 3ds Max', 'شغّل برنامج 3ds Max لتجد شريط أدوات Maxtree مدمجاً تلقائياً في الواجهة الرئيسية للبرنامج.'],
                    ['تسجيل الدخول للمكتبة', 'اضغط على أيقونة الأداة وسجّل دخولك بحساب الأكاديمية للوصول الفوري إلى مكتبة البلوكات والنباتات.'],
                ]),
                'faqs' => [],
                'contentSections' => [],
                'activation' => $this->activation('maxtree', false, true, false),
            ],
        ];
    }

    private function activation(string $provider, bool $approval, bool $expiration, bool $devices): array
    {
        return [
            'activation_enabled' => true, 'provider' => $provider,
            'requires_admin_approval' => $approval,
            'supports_expiration' => $expiration,
            'supports_renewal' => $expiration,
            'supports_device_revocation' => $devices,
            'license_requirements_ar' => 'يتطلب حساباً معتمداً وترخيصاً مفعلاً من إدارة الأكاديمية. الترخيص مستقل لكل منتج.',
            'license_requirements_en' => 'Requires an approved account and an active license managed by the Academy. Licenses are independent per product.',
            'activation_instructions_ar' => 'سجّل الدخول بحساب الأكاديمية، ثم اتبع تعليمات ربط الجهاز الخاصة بالأداة.',
            'activation_instructions_en' => 'Sign in with your Academy account, then follow the device authorization instructions for this tool.',
            'support_information_ar' => 'تواصل مع إدارة الأكاديمية عبر صفحة الدعم إذا استمرت مشكلة التفعيل.',
            'support_information_en' => 'Contact Academy support if activation still fails.',
        ];
    }

    private function features(array $titles): array
    {
        return collect($titles)->map(fn ($title, $i) => [
            'title_ar' => $title, 'display_order' => $i, 'is_visible' => true,
        ])->all();
    }

    private function steps(array $rows): array
    {
        return collect($rows)->map(fn ($row, $i) => [
            'title_ar' => $row[0], 'instructions_ar' => $row[1], 'display_order' => $i, 'is_visible' => true,
        ])->all();
    }

    private function size(string $path, string $disk): int
    {
        try { return Storage::disk($disk)->exists($path) ? Storage::disk($disk)->size($path) : 0; }
        catch (\Throwable) { return 0; }
    }

    private function checksum(string $path, string $disk): ?string
    {
        try {
            return Storage::disk($disk)->exists($path) ? hash_file('sha256', Storage::disk($disk)->path($path)) : null;
        } catch (\Throwable) {
            return null;
        }
    }
}
