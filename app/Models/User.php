<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property bool $is_admin
 * @property bool $is_supervisor
 * @property bool $can_manage_tools
 * @property bool $is_active
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\Course> $courses
 * @property-read \App\Models\MaxtreeLicense|null $maxtreeLicense
 * @property-read \App\Models\SketchupLicense|null $sketchupLicense
 * @property-read \App\Models\AutocadLicense|null $autocadLicense
 * @property-read object{is_completed?: bool, status?: string}|null $pivot
 */
#[Fillable([
    'uuid',
    'name',
    'email',
    'password',
    'is_admin',
    'is_supervisor',
    'can_manage_tools',
    'is_active',
    'google_id',
    'official_english_name',
    'is_english_name_locked',
    'english_name_locked_at',
    'english_name_locked_by_admin_id',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, HasPublicUuid;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'is_supervisor' => 'boolean',
            'can_manage_tools' => 'boolean',
            'is_active' => 'boolean',
            'is_english_name_locked' => 'boolean',
            'english_name_locked_at' => 'datetime',
        ];
    }

    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'course_user')->withPivot('status')->withTimestamps();
    }

    public function sessions(): BelongsToMany
    {
        return $this->belongsToMany(Session::class, 'session_user')->withPivot('is_completed')->withTimestamps();
    }

    public function sketchupLicense(): HasOne
    {
        return $this->hasOne(SketchupLicense::class);
    }

    public function maxtreeLicense(): HasOne
    {
        return $this->hasOne(MaxtreeLicense::class);
    }

    public function autocadLicense(): HasOne
    {
        return $this->hasOne(AutocadLicense::class);
    }

    public function roundEnrollments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(RoundEnrollment::class);
    }

    public function studentProjectSubmissions(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(StudentProjectSubmission::class);
    }

    public function certificateRequests(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(CertificateRequest::class);
    }

    public function certificates(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Certificate::class);
    }

    public function adminCourseAssignments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(AdminCourseAssignment::class);
    }

    public function assignedCourses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'admin_course_assignments')->withTimestamps();
    }

    public function questionnaireSubmissions(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(QuestionnaireSubmission::class);
    }

    /**
     * Check if user is a Global Supervisor (admin with unrestricted access across all courses).
     */
    public function isSupervisor(): bool
    {
        return (bool) $this->is_admin && (bool) $this->is_supervisor;
    }

    /**
     * Tools CMS access is explicit. Global Supervisors always have it;
     * other system administrators need the dedicated permission.
     * Course Admins do not receive it implicitly.
     */
    public function canManageTools(): bool
    {
        return (bool) $this->is_admin && ($this->isSupervisor() || (bool) $this->can_manage_tools);
    }

    public function canManageLicensing(): bool
    {
        return (bool) $this->is_admin && $this->isSupervisor();
    }

    /**
     * Check if user is authorized to manage a specific course.
     * Global Supervisor has full access; Course Admin is scoped to assigned courses.
     */
    public function canManageCourse(Course|int $course): bool
    {
        if (! $this->is_admin) {
            return false;
        }

        if ($this->isSupervisor()) {
            return true;
        }

        $courseId = $course instanceof Course ? $course->id : $course;

        return $this->assignedCourses()->where('courses.id', $courseId)->exists();
    }

    /**
     * Retrieve the user for a bound route parameter.
     * Frontend APIs and public routes must resolve users strictly by UUID.
     * Legacy numeric IDs are kept exclusively for authorized CAD functionality and admin user management.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        if (is_string($value) && \Illuminate\Support\Str::isUuid($value)) {
            return $this->where('uuid', $value)->first();
        }

        // Keep numeric legacy routing exclusively where necessary for existing authorized CAD / admin functionality
        if (is_numeric($value)) {
            $currentRoute = request()?->route()?->getName() ?? '';
            $currentUri = request()?->path() ?? '';

            if (
                str_contains($currentUri, 'admin/users') ||
                str_contains($currentUri, 'sketchup') ||
                str_contains($currentUri, 'autocad') ||
                str_contains($currentUri, 'maxtree') ||
                str_starts_with($currentRoute, 'admin.users.')
            ) {
                return $this->where('id', $value)->first();
            }

            return null;
        }

        return null;
    }

    /**
     * Lock the student's official English name upon first certificate request.
     */
    public function lockOfficialEnglishName(string $englishName): void
    {
        $this->update([
            'official_english_name' => trim($englishName),
            'is_english_name_locked' => true,
            'english_name_locked_at' => now(),
        ]);
    }

    /**
     * Only Global Supervisor may correct a locked official English name.
     */
    public function updateOfficialEnglishNameBySupervisor(User $supervisor, string $englishName, ?string $reason = null): void
    {
        if (! $supervisor->isSupervisor()) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Only the Global Supervisor may correct a locked official English name.');
        }

        $oldName = $this->official_english_name;

        $this->update([
            'official_english_name' => trim($englishName),
            'is_english_name_locked' => true,
            'english_name_locked_at' => now(),
            'english_name_locked_by_admin_id' => $supervisor->id,
        ]);

        // Sync non-historical certificates with updated student English name
        $this->certificates()->where('is_historical', false)->update([
            'student_name_english' => trim($englishName),
        ]);

        AuditLog::record($supervisor, 'official_english_name_corrected', $this, [
            'official_english_name' => $oldName,
        ], [
            'official_english_name' => trim($englishName),
            'reason' => $reason,
        ]);
    }
}
