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
        'uuid', 'title', 'description', 'price', 'image_path', 'certificate_template', 'default_certificate_template_id'
    ];

    public function sessions(): HasMany
    {
        return $this->hasMany(Session::class);
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'course_user')->withPivot('status')->withTimestamps();
    }

    public function rounds(): HasMany
    {
        return $this->hasMany(Round::class);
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
}
