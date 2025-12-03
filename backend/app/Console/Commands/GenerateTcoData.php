<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Asset;
use App\Models\TcoData;

class GenerateTcoData extends Command
{
    protected $signature = 'tco:generate {--force : Force regenerate TCO for assets that already have TCO data}';
    protected $description = 'Generate TCO data for all assets';

    public function handle()
    {
        $force = $this->option('force');
        
        $this->info('Starting TCO data generation...');
        
        $assets = Asset::all();
        
        if ($assets->count() === 0) {
            $this->warn('No assets found.');
            return 0;
        }
        
        $this->info("Found {$assets->count()} assets.");
        
        $generated = 0;
        $skipped = 0;
        $updated = 0;
        
        foreach ($assets as $asset) {
            $existingTco = TcoData::where('asset_id', $asset->id)->first();
            
            if ($existingTco && !$force) {
                $this->line("Skipping {$asset->name} (TCO already exists)");
                $skipped++;
                continue;
            }
            
            $tcoData = $this->autoCalculateTco($asset);
            
            if ($existingTco) {
                $this->line("Updated TCO for {$asset->name}: Total={$tcoData->tco_total}€, Annual={$tcoData->tco_annual}€");
                $updated++;
            } else {
                $this->line("Generated TCO for {$asset->name}: Total={$tcoData->tco_total}€, Annual={$tcoData->tco_annual}€");
                $generated++;
            }
        }
        
        $this->info("\nSummary:");
        $this->info("Generated: {$generated}");
        $this->info("Updated: {$updated}");
        $this->info("Skipped: {$skipped}");
        
        return 0;
    }
    
    private function autoCalculateTco(Asset $asset): TcoData
    {
        $purchasePrice = $asset->purchase_price ?? 0;
        $maintenanceCost = $asset->maintenanceHistory()->sum('cost') ?? 0;
        
        // Estimate operational costs (10% of purchase price per year)
        $ownershipMonths = $asset->purchase_date ? now()->diffInMonths($asset->purchase_date) : 0;
        $ownershipYears = max($ownershipMonths / 12, 1); // At least 1 year
        $operationalCost = $purchasePrice * 0.10 * $ownershipYears;
        
        $usefulLifeYears = $asset->useful_life_years ?? 5;
        $tcoTotal = $purchasePrice + $maintenanceCost + $operationalCost;
        $tcoAnnual = $usefulLifeYears > 0 ? $tcoTotal / $usefulLifeYears : 0;

        $tcoData = TcoData::updateOrCreate(
            ['asset_id' => $asset->id],
            [
                'capex_purchase_price' => $purchasePrice,
                'capex_installation' => 0,
                'capex_training' => 0,
                'capex_other' => 0,
                'opex_energy' => $operationalCost,
                'opex_consumables' => 0,
                'opex_insurance' => 0,
                'opex_other' => 0,
                'maintenance_preventive' => 0,
                'maintenance_corrective' => $maintenanceCost,
                'maintenance_parts' => 0,
                'personnel_operator_cost' => 0,
                'personnel_admin_cost' => 0,
                'downtime_cost' => 0,
                'downtime_hours' => 0,
                'disposal_cost' => 0,
                'residual_value' => 0,
                'indirect_storage' => 0,
                'indirect_depreciation' => 0,
                'indirect_other' => 0,
                'duree_vie_prevue_annees' => $usefulLifeYears,
                'tco_total' => $tcoTotal,
                'tco_annual' => $tcoAnnual,
            ]
        );

        return $tcoData;
    }
}
