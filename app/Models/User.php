<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property bool $is_admin
 * @property bool $is_active
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\Course> $courses
 * @property-read \App\Models\MaxtreeLicense|null $maxtreeLicense
 * @property-read \App\Models\SketchupLicense|null $sketchupLicense
 * @property-read \App\Models\AutocadLicense|null $autocadLicense
 * @property-read object{is_completed?: bool, status?: string}|null $pivot
 */
#[Fillable(['name', 'email', 'password', 'is_admin', 'is_active', 'google_id', 'official_english_name'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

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
            'is_active' => 'boolean',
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
}
