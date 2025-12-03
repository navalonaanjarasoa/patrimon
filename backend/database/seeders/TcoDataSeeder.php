<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Asset;
use App\Models\TcoData;
use Illuminate\Support\Facades\DB;

class TcoDataSeeder extends Seeder
{
    public function run(): void
    {
        echo "🔧 Seeding TCO Data...\n";

        // Get all assets that don't have TCO data yet
        $assets = Asset::whereDoesntHave('tcoData')->get();

        if ($assets->isEmpty()) {
            echo "⚠️  All assets already have TCO data\n";
            return;
        }

        echo "📊 Found {$assets->count()} assets without TCO data\n";

        foreach ($assets as $asset) {
            $purchasePrice = $asset->purchase_price ?? 10000;
            
            // Generate realistic TCO data
            $capexPurchase = $purchasePrice;
            $capexInstallation = $purchasePrice * 0.05; // 5% of purchase price
            $capexTraining = $purchasePrice * 0.02; // 2% of purchase price
            
            $opexEnergy = $purchasePrice * 0.03; // 3% annually
            $opexConsumables = $purchasePrice * 0.02;
            $opexInsurance = $purchasePrice * 0.01;
            
            $maintenancePreventive = $purchasePrice * 0.04;
            $maintenanceCorrective = $purchasePrice * 0.03;
            
            $lifeYears = $asset->useful_life_years ?? 5;
            
            $tcoTotal = $capexPurchase + $capexInstallation + $capexTraining +
                       ($opexEnergy + $opexConsumables + $opexInsurance) * $lifeYears +
                       ($maintenancePreventive + $maintenanceCorrective) * $lifeYears;
            
            $tcoAnnual = $tcoTotal / $lifeYears;

            TcoData::create([
                'asset_id' => $asset->id,
                'capex_purchase_price' => $capexPurchase,
                'capex_installation' => $capexInstallation,
                'capex_training' => $capexTraining,
                'capex_other' => 0,
                'opex_energy' => $opexEnergy,
                'opex_consumables' => $opexConsumables,
                'opex_insurance' => $opexInsurance,
                'opex_other' => 0,
                'maintenance_preventive' => $maintenancePreventive,
                'maintenance_corrective' => $maintenanceCorrective,
                'maintenance_parts' => 0,
                'personnel_operator_cost' => 0,
                'personnel_admin_cost' => 0,
                'downtime_cost' => 0,
                'downtime_hours' => 0,
                'disposal_cost' => 0,
                'residual_value' => $purchasePrice * 0.10, // 10% residual value
                'indirect_storage' => 0,
                'indirect_depreciation' => 0,
                'indirect_other' => 0,
                'duree_vie_prevue_annees' => $lifeYears,
                'tco_total' => $tcoTotal,
                'tco_annual' => $tcoAnnual,
            ]);

            echo "  ✓ Created TCO for: {$asset->name}\n";
        }

        $totalTco = TcoData::count();
        echo "\n✅ TCO Data seeding complete! Total TCO records: {$totalTco}\n";
    }
}
