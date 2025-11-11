<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TcoData extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'asset_id',
        'capex_purchase_price',
        'capex_installation',
        'capex_training',
        'capex_other',
        'opex_energy',
        'opex_consumables',
        'opex_insurance',
        'opex_other',
        'maintenance_preventive',
        'maintenance_corrective',
        'maintenance_parts',
        'personnel_operator_cost',
        'personnel_admin_cost',
        'downtime_cost',
        'downtime_hours',
        'disposal_cost',
        'residual_value',
        'indirect_storage',
        'indirect_depreciation',
        'indirect_other',
        'duree_vie_prevue_annees',
        'tco_total',
        'tco_annual',
    ];

    protected $casts = [
        'capex_purchase_price' => 'decimal:2',
        'capex_installation' => 'decimal:2',
        'capex_training' => 'decimal:2',
        'capex_other' => 'decimal:2',
        'opex_energy' => 'decimal:2',
        'opex_consumables' => 'decimal:2',
        'opex_insurance' => 'decimal:2',
        'opex_other' => 'decimal:2',
        'maintenance_preventive' => 'decimal:2',
        'maintenance_corrective' => 'decimal:2',
        'maintenance_parts' => 'decimal:2',
        'personnel_operator_cost' => 'decimal:2',
        'personnel_admin_cost' => 'decimal:2',
        'downtime_cost' => 'decimal:2',
        'downtime_hours' => 'integer',
        'disposal_cost' => 'decimal:2',
        'residual_value' => 'decimal:2',
        'indirect_storage' => 'decimal:2',
        'indirect_depreciation' => 'decimal:2',
        'indirect_other' => 'decimal:2',
        'duree_vie_prevue_annees' => 'integer',
        'tco_total' => 'decimal:2',
        'tco_annual' => 'decimal:2',
    ];

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    /**
     * Calculate total TCO
     */
    public function calculateTCO(): float
    {
        $capex = $this->capex_purchase_price + $this->capex_installation + 
                 $this->capex_training + $this->capex_other;
        
        $opex = $this->opex_energy + $this->opex_consumables + 
                $this->opex_insurance + $this->opex_other;
        
        $maintenance = $this->maintenance_preventive + $this->maintenance_corrective + 
                       $this->maintenance_parts;
        
        $personnel = $this->personnel_operator_cost + $this->personnel_admin_cost;
        
        $indirect = $this->indirect_storage + $this->indirect_depreciation + 
                    $this->indirect_other;
        
        $endOfLife = $this->disposal_cost - $this->residual_value;
        
        return (float) ($capex + $opex + $maintenance + $personnel + 
                        $this->downtime_cost + $indirect + $endOfLife);
    }
}
