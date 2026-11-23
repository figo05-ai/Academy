<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoundProjectRequirement extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::saving(function (RoundProjectRequirement $req) {
            if (empty($req->min_images) && isset($req->required_images_count)) {
                $req->min_images = $req->required_images_count;
            }
            if (empty($req->max_images) && isset($req->required_images_count, $req->max_optional_images_count)) {
                $req->max_images = $req->required_images_count + $req->max_optional_images_count;
            }
        });
    }

    protected $fillable = [
        'round_id',
        'title',
        'description',
        'required_images_count',
        'max_optional_images_count',
        'min_images',
        'max_images',
        'max_resubmissions',
        'grace_period_days',
        'grace_period_ends_at',
        'submissions_open_at',
        'submissions_close_at',
    ];

    protected function casts(): array
    {
        return [
            'required_images_count' => 'integer',
            'max_optional_images_count' => 'integer',
            'min_images' => 'integer',
            'max_images' => 'integer',
            'max_resubmissions' => 'integer',
            'grace_period_days' => 'integer',
            'grace_period_ends_at' => 'datetime',
            'submissions_open_at' => 'datetime',
            'submissions_close_at' => 'datetime',
        ];
    }

    public function isOpen(?\Carbon\CarbonInterface $now = null): bool
    {
        $now = $now ?? now();
        return $now->gte($this->submissions_open_at) && $now->lte($this->submissions_close_at);
    }

    public function isInGracePeriod(?\Carbon\CarbonInterface $now = null): bool
    {
        $now = $now ?? now();

        if ($now->lte($this->submissions_close_at)) {
            return false;
        }

        if ($this->grace_period_ends_at) {
            return $now->lte($this->grace_period_ends_at);
        }

        if ($this->grace_period_days > 0 && $this->submissions_close_at) {
            return $now->lte($this->submissions_close_at->copy()->addDays($this->grace_period_days));
        }

        return false;
    }

    public function effectiveDeadlineFor(?StudentProjectSubmission $submission = null): ?\Carbon\CarbonInterface
    {
        if ($submission && $submission->individual_deadline_extension) {
            return $submission->individual_deadline_extension;
        }

        if ($this->grace_period_ends_at) {
            return $this->grace_period_ends_at;
        }

        if ($this->grace_period_days > 0 && $this->submissions_close_at) {
            return $this->submissions_close_at->copy()->addDays($this->grace_period_days);
        }

        return $this->submissions_close_at;
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }
}
