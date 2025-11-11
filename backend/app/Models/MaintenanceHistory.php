<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaintenanceHistory extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'maintenance_history';

    protected $fillable = [
        'asset_id',
        'schedule_id',
        'maintenance_date',
        'performed_date',
        'maintenance_type',
        'title',
        'description',
        'technician',
        'performed_by',
        'cost',
        'actual_cost',
        'usage_value',
        'downtime_hours',
        'notes',
        'status',
        'created_by',
    ];

    protected $casts = [
        'maintenance_date' => 'date',
        'cost' => 'decimal:2',
        'usage_value' => 'integer',
        'downtime_hours' => 'integer',
    ];

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(MaintenanceSchedule::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
