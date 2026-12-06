<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            if (! Schema::hasColumn('courses', 'catalog_placement')) {
                $table->string('catalog_placement', 32)->default('general')->after('certificate_template');
            }
            if (! Schema::hasColumn('courses', 'training_program')) {
                $table->string('training_program', 64)->nullable()->after('catalog_placement');
            }
            if (! Schema::hasColumn('courses', 'delivery_mode')) {
                $table->string('delivery_mode', 32)->nullable()->after('training_program');
            }
            if (! Schema::hasColumn('courses', 'has_digital_content')) {
                $table->boolean('has_digital_content')->default(false)->after('delivery_mode');
            }
            if (! Schema::hasColumn('courses', 'is_published')) {
                $table->boolean('is_published')->default(true)->after('has_digital_content');
            }
        });

        if (! Schema::hasTable('instructors')) {
            Schema::create('instructors', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('slug')->unique();
                $table->string('name');
                $table->string('title')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });

            $now = now();
            $seedInstructors = [
                ['slug' => 'eslam-elshaer', 'name' => 'م. إسلام الشاعر', 'title' => 'مؤسس المكتب الفني للآندسكيب'],
                ['slug' => 'george-alexander', 'name' => 'م. جورج ألكسندر', 'title' => 'مهندس تصميم لآندسكيب'],
                ['slug' => 'khedr-shaarawy', 'name' => 'م. خضر شعراوي', 'title' => 'مهندس مكتب فني'],
                ['slug' => 'miada-ibrahim', 'name' => 'م. ميادة إبراهيم', 'title' => 'مهندسة تصميم لآندسكيب'],
            ];

            foreach ($seedInstructors as $inst) {
                DB::table('instructors')->insert([
                    'uuid' => (string) Str::uuid(),
                    'slug' => $inst['slug'],
                    'name' => $inst['name'],
                    'title' => $inst['title'],
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        if (! Schema::hasTable('course_instructor')) {
            Schema::create('course_instructor', function (Blueprint $table) {
                $table->id();
                $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
                $table->foreignId('instructor_id')->constrained('instructors')->cascadeOnDelete();
                $table->timestamps();
                $table->unique(['course_id', 'instructor_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('course_instructor');
        Schema::dropIfExists('instructors');

        Schema::table('courses', function (Blueprint $table) {
            foreach (['catalog_placement', 'training_program', 'delivery_mode', 'has_digital_content', 'is_published'] as $col) {
                if (Schema::hasColumn('courses', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
