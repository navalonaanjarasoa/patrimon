<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MaintenanceSchedule extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'asset_id',
        'name',
        'title',
        'description',
        'type',
        'frequency',
        'frequency_value',
        'next_due_date',
        'last_performed_date',
        'interval_type',
        'interval_value',
        'interval_unit',
        'last_maintenance_date',
        'last_maintenance_value',
        'estimated_cost',
        'assigned_to',
        'status',
        'is_critical',
        'is_active',
        'notes',
    ];

    protected $casts = [
        'last_maintenance_date' => 'date',
        'next_due_date' => 'date',
        'last_performed_date' => 'date',
        'estimated_cost' => 'decimal:2',
        'interval_value' => 'integer',
        'last_maintenance_value' => 'integer',
        'is_critical' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function history(): HasMany
    {
        return $this->hasMany(MaintenanceHistory::class, 'schedule_id');
    }

    /**
     * Check if maintenance is due
     */
    public function isDue(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        return $this->next_due_date && now()->gte($this->next_due_date);
    }

    /**
     * Update the next due date based on frequency
     */
    public function updateNextDueDate(): void
    {
        if (!$this->next_due_date) {
            return;
        }

        $nextDate = match($this->frequency) {
            'daily' => now()->addDay(),
            'weekly' => now()->addWeek(),
            'monthly' => now()->addMonth(),
            'quarterly' => now()->addMonths(3),
            'semi_annual' => now()->addMonths(6),
            'annual' => now()->addYear(),
            'biennial' => now()->addYears(2),
            'custom' => now()->addDays($this->frequency_value ?? 30),
            default => now()->addMonth(),
        };

        $this->update([
            'next_due_date' => $nextDate,
            'last_performed_date' => now(),
        ]);
    }
}
