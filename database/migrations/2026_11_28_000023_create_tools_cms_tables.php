<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tools', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->string('slug', 120)->unique();
            $table->string('name_ar');
            $table->string('name_en');
            $table->string('category', 120)->nullable();
            $table->string('badge')->nullable();
            $table->text('short_description_ar')->nullable();
            $table->text('short_description_en')->nullable();
            $table->longText('description_ar')->nullable();
            $table->longText('description_en')->nullable();
            $table->text('instructions_ar')->nullable();
            $table->text('instructions_en')->nullable();
            $table->string('logo_path')->nullable();
            $table->string('cover_path')->nullable();
            $table->string('icon_bg', 40)->nullable();
            $table->string('icon_color', 40)->nullable();
            $table->string('status', 20)->default('draft')->index();
            $table->unsignedInteger('display_order')->default(0)->index();
            $table->boolean('is_download_public')->default(true);
            $table->boolean('is_visible')->default(true);
            $table->string('seo_title')->nullable();
            $table->text('seo_description')->nullable();
            $table->string('legacy_key', 40)->nullable()->unique();
            $table->timestamp('published_at')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->foreignId('created_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('tool_versions', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('version_number', 50);
            $table->date('release_date')->nullable();
            $table->longText('release_notes')->nullable();
            $table->string('supported_os')->nullable();
            $table->string('compatible_versions')->nullable();
            $table->string('architecture', 30)->nullable();
            $table->string('installer_filename');
            $table->string('installer_path')->nullable();
            $table->string('installer_disk', 40)->default('local');
            $table->unsignedBigInteger('file_size')->default(0);
            $table->string('checksum_sha256', 64)->nullable();
            $table->boolean('is_download_available')->default(true);
            $table->string('status', 20)->default('draft')->index();
            $table->boolean('is_current')->default(false)->index();
            $table->foreignId('created_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['tool_id', 'version_number']);
        });

        Schema::create('tool_specifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('label_ar');
            $table->string('label_en')->nullable();
            $table->text('value_ar');
            $table->text('value_en')->nullable();
            $table->string('direction', 5)->default('rtl');
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });

        Schema::create('tool_features', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('title_ar');
            $table->string('title_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->text('description_en')->nullable();
            $table->string('icon', 80)->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });

        Schema::create('tool_installation_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('title_ar');
            $table->string('title_en')->nullable();
            $table->text('instructions_ar');
            $table->text('instructions_en')->nullable();
            $table->string('image_path')->nullable();
            $table->string('video_path')->nullable();
            $table->string('video_url', 2048)->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });

        Schema::create('tool_faqs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('question_ar');
            $table->string('question_en')->nullable();
            $table->text('answer_ar');
            $table->text('answer_en')->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });

        Schema::create('tool_media', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('type', 20);
            $table->string('title')->nullable();
            $table->string('path')->nullable();
            $table->string('url', 2048)->nullable();
            $table->string('disk', 40)->default('public');
            $table->string('mime_type', 120)->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->foreignId('uploaded_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('tool_content_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->cascadeOnDelete();
            $table->string('section_key', 80);
            $table->string('title_ar');
            $table->string('title_en')->nullable();
            $table->longText('body_ar')->nullable();
            $table->longText('body_en')->nullable();
            $table->string('icon', 80)->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
            $table->unique(['tool_id', 'section_key']);
        });

        Schema::create('tool_activation_configs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->unique()->constrained('tools')->cascadeOnDelete();
            $table->boolean('activation_enabled')->default(false);
            $table->string('provider', 60)->default('none')->index();
            $table->unsignedInteger('max_devices')->nullable();
            $table->boolean('requires_admin_approval')->default(false);
            $table->boolean('supports_expiration')->default(false);
            $table->boolean('supports_renewal')->default(false);
            $table->boolean('supports_device_revocation')->default(false);
            $table->text('activation_requirements_ar')->nullable();
            $table->text('activation_requirements_en')->nullable();
            $table->text('license_requirements_ar')->nullable();
            $table->text('license_requirements_en')->nullable();
            $table->text('device_limitations_ar')->nullable();
            $table->text('device_limitations_en')->nullable();
            $table->text('activation_instructions_ar')->nullable();
            $table->text('activation_instructions_en')->nullable();
            $table->text('renewal_information_ar')->nullable();
            $table->text('renewal_information_en')->nullable();
            $table->text('troubleshooting_ar')->nullable();
            $table->text('troubleshooting_en')->nullable();
            $table->text('support_information_ar')->nullable();
            $table->text('support_information_en')->nullable();
            $table->timestamps();
        });

        Schema::create('tool_activation_events', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('tool_id')->constrained('tools')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('provider', 60);
            $table->string('action', 60);
            $table->string('status', 30)->nullable();
            $table->string('device_label')->nullable();
            $table->string('device_hash', 64)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('tool_download_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tool_id')->constrained('tools')->restrictOnDelete();
            $table->foreignId('tool_version_id')->constrained('tool_versions')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::table('tools', function (Blueprint $table) {
            $table->index(['status', 'is_visible', 'display_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tool_download_events');
        Schema::dropIfExists('tool_activation_events');
        Schema::dropIfExists('tool_activation_configs');
        Schema::dropIfExists('tool_content_sections');
        Schema::dropIfExists('tool_media');
        Schema::dropIfExists('tool_faqs');
        Schema::dropIfExists('tool_installation_steps');
        Schema::dropIfExists('tool_features');
        Schema::dropIfExists('tool_specifications');
        Schema::dropIfExists('tool_versions');
        Schema::dropIfExists('tools');
    }
};
