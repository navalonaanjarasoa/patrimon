<?php

namespace App\Console\Commands;

use App\Models\Asset;
use App\Models\TcoData;
use Illuminate\Console\Command;

class GenerateMissingTco extends Command
{
    protected $signature = 'tco:generate-missing';
    protected $description = 'Generate TCO data for all assets that do not have it yet';

    public function handle()
    {
        $this->info('Starting TCO data generation...');
        
        $assetsWithoutTco = Asset::whereDoesntHave('tcoData')->get();
        
        if ($assetsWithoutTco->isEmpty()) {
            $this->info('All assets already have TCO data!');
            return 0;
        }
        
        $this->info("Found {$assetsWithoutTco->count()} assets without TCO data");
        
        $bar = $this->output->createProgressBar($assetsWithoutTco->count());
        $bar->start();
        
        foreach ($assetsWithoutTco as $asset) {
            $this->generateTcoForAsset($asset);
            $bar->advance();
        }
        
        $bar->finish();
        $this->newLine();
        $this->info("✅ Successfully generated TCO data for {$assetsWithoutTco->count()} assets!");
        
        return 0;
    }
    
    private function generateTcoForAsset(Asset $asset)
    {
        $purchasePrice = $asset->purchase_price ?? 0;
        $maintenanceCost = $asset->maintenanceHistory()->sum('cost') ?? 0;
        
        // Estimate operational costs (10% of purchase price per year)
        $ownershipMonths = $asset->purchase_date ? now()->diffInMonths($asset->purchase_date) : 0;
        $ownershipYears = max($ownershipMonths / 12, 0);
        $operationalCost = $purchasePrice * 0.10 * $ownershipYears;
        
        $lifeYears = $asset->useful_life_years ?? 5;
        $tcoTotal = $purchasePrice + $maintenanceCost + $operationalCost;
        
        TcoData::create([
            'asset_id' => $asset->id,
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
            'duree_vie_prevue_annees' => $lifeYears,
            'tco_total' => $tcoTotal,
            'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
        ]);
    }
}
