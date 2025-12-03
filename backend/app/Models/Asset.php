<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Asset extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'name',
        'serial_number',
        'model',
        'manufacturer',
        'supplier',
        'company_id',
        'category_id',
        'location_id',
        'assigned_to',
        'purchase_date',
        'purchase_price',
        'status',
        'condition',
        'notes',
        'description',
        'warranty_expiration',
        'depreciation_method',
        'depreciation_rate',
        'useful_life_years',
        'salvage_value',
        'total_units',
        'units_used',
        'current_usage_value',
        'usage_unit',
        'image_url',
        'asset_tag',
    ];

    protected $casts = [
        'purchase_date' => 'date',
        'purchase_price' => 'decimal:2',
        'depreciation_rate' => 'decimal:2',
        'salvage_value' => 'decimal:2',
        'useful_life_years' => 'integer',
        'total_units' => 'integer',
        'units_used' => 'integer',
        'current_usage_value' => 'integer',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function maintenanceSchedules(): HasMany
    {
        return $this->hasMany(MaintenanceSchedule::class);
    }

    public function maintenanceHistory(): HasMany
    {
        return $this->hasMany(MaintenanceHistory::class);
    }

    public function tcoData(): HasOne
    {
        return $this->hasOne(TcoData::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(AssetAttachment::class);
    }

    public function inventoryItems(): HasMany
    {
        return $this->hasMany(InventoryItem::class);
    }

    /**
     * Calculate current book value based on depreciation method
     */
    public function calculateCurrentValue(): float
    {
        if ($this->depreciation_method === 'none' || !$this->purchase_price) {
            return (float) $this->purchase_price ?? 0;
        }

        $yearsElapsed = now()->diffInYears($this->purchase_date);
        
        return match($this->depreciation_method) {
            'linear' => $this->calculateLinearDepreciation($yearsElapsed),
            'declining_balance' => $this->calculateDecliningBalanceDepreciation($yearsElapsed),
            'units_of_production' => $this->calculateUnitsOfProductionDepreciation(),
            default => (float) $this->purchase_price,
        };
    }

    protected function calculateLinearDepreciation(float $years): float
    {
        if (!$this->useful_life_years) return (float) $this->purchase_price;
        
        $annualDepreciation = ($this->purchase_price - ($this->salvage_value ?? 0)) / $this->useful_life_years;
        $totalDepreciation = $annualDepreciation * min($years, $this->useful_life_years);
        
        return max((float) ($this->purchase_price - $totalDepreciation), (float) ($this->salvage_value ?? 0));
    }

    protected function calculateDecliningBalanceDepreciation(float $years): float
    {
        if (!$this->depreciation_rate) return (float) $this->purchase_price;
        
        $currentValue = $this->purchase_price;
        $rate = $this->depreciation_rate / 100;
        
        for ($i = 0; $i < floor($years); $i++) {
            $currentValue *= (1 - $rate);
        }
        
        return max((float) $currentValue, (float) ($this->salvage_value ?? 0));
    }

    protected function calculateUnitsOfProductionDepreciation(): float
    {
        if (!$this->total_units || $this->total_units == 0) {
            return (float) $this->purchase_price;
        }
        
        $depreciableAmount = $this->purchase_price - ($this->salvage_value ?? 0);
        $perUnitDepreciation = $depreciableAmount / $this->total_units;
        $totalDepreciation = $perUnitDepreciation * $this->units_used;
        
        return max((float) ($this->purchase_price - $totalDepreciation), (float) ($this->salvage_value ?? 0));
    }
}
