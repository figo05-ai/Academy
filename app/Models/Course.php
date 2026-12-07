<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property \Illuminate\Database\Eloquent\Collection<int, \App\Models\Session> $sessions
 * @property \Illuminate\Database\Eloquent\Collection<int, \App\Models\User> $users
 * @property string|null $image_path
 */
class Course extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid', 'title', 'description', 'price', 'image_path', 'certificate_template', 'default_certificate_template_id',
        'catalog_placement', 'training_program', 'delivery_mode', 'has_digital_content', 'is_published', 'is_featured',
    ];

    protected $casts = [
        'has_digital_content' => 'boolean',
        'is_published' => 'boolean',
        'is_featured' => 'boolean',
    ];

    public function instructors(): BelongsToMany
    {
        return $this->belongsToMany(Instructor::class, 'course_instructor')->withTimestamps();
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(Session::class);
    }

    public function topics(): HasMany
    {
        return $this->hasMany(CourseTopic::class)->orderBy('display_order');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'course_user')->withPivot('status')->withTimestamps();
    }

    public function rounds(): HasMany
    {
        return $this->hasMany(Round::class);
    }

    public function activeRounds(): HasMany
    {
        return $this->hasMany(Round::class)->where('status', 'active');
    }

    public function courseAdmins(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'admin_course_assignments')->withTimestamps();
    }

    public function certificateTemplates(): HasMany
    {
        return $this->hasMany(CertificateTemplate::class);
    }

    public function defaultCertificateTemplate(): BelongsTo
    {
        return $this->belongsTo(CertificateTemplate::class, 'default_certificate_template_id');
    }

    public function questionnaireQuestions(): HasMany
    {
        return $this->hasMany(QuestionnaireQuestion::class)->orderBy('sort_order');
    }

    public function questionnaireSubmissions(): HasMany
    {
        return $this->hasMany(QuestionnaireSubmission::class);
    }

    public function assignedAdmins(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(User::class, 'admin_course_assignments')->withTimestamps();
    }

    public function admins(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->assignedAdmins();
    }

    /**
     * Retrieve the course for a bound route parameter.
     * V1 APIs strictly resolve by UUID. Legacy admin routes allow numeric ID.
     */
    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        if (is_string($value) && \Illuminate\Support\Str::isUuid($value)) {
            return $this->where('uuid', $value)->first();
        }

        if (is_numeric($value)) {
            $currentUri = request()?->path() ?? '';
            if (str_starts_with($currentUri, 'admin/courses')) {
                return $this->where('id', $value)->first();
            }
        }

        return null;
    }
}
