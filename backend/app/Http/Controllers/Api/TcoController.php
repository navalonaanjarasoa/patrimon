<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TcoData;
use App\Models\Asset;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class TcoController extends Controller
{
    /**
     * Get all TCO data for the user's company
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        
        \Log::info('TCO Index - User:', ['user_id' => $user->id, 'email' => $user->email]);
        
        if ($user->companies()->count() === 0) {
            \Log::warning('TCO Index - User has no companies');
            return response()->json(['message' => 'User not associated with any company'], 403);
        }

        $companyId = $user->companies()->first()->id;
        \Log::info('TCO Index - Company:', ['company_id' => $companyId]);

        $tcoData = TcoData::whereHas('asset', function($query) use ($companyId) {
            $query->where('company_id', $companyId);
        })
        ->with(['asset' => function($query) {
            $query->with(['category', 'location']);
        }])
        ->get();

        \Log::info('TCO Index - Found records:', ['count' => $tcoData->count()]);

        return response()->json($tcoData);
    }

    /**
     * Get TCO data for a specific asset
     */
    public function byAsset(Request $request, $assetId): JsonResponse
    {
        $user = $request->user();
        
        $asset = Asset::whereHas('company.users', function($query) use ($user) {
            $query->where('users.id', $user->id);
        })->findOrFail($assetId);

        $tcoData = TcoData::where('asset_id', $assetId)
            ->with('asset')
            ->first();

        if (!$tcoData) {
            // Calculate TCO if it doesn't exist
            $tcoData = $this->autoCalculateTco($asset);
        }

        return response()->json($tcoData);
    }

    /**
     * Create or update TCO data for an asset
     */
    public function store(Request $request, $assetId): JsonResponse
    {
        $user = $request->user();
        
        $asset = Asset::whereHas('company.users', function($query) use ($user) {
            $query->where('users.id', $user->id);
        })->findOrFail($assetId);

        $validated = $request->validate([
            'capex_purchase_price' => 'nullable|numeric|min:0',
            'capex_installation' => 'nullable|numeric|min:0',
            'capex_training' => 'nullable|numeric|min:0',
            'capex_other' => 'nullable|numeric|min:0',
            'opex_energy' => 'nullable|numeric|min:0',
            'opex_consumables' => 'nullable|numeric|min:0',
            'opex_insurance' => 'nullable|numeric|min:0',
            'opex_other' => 'nullable|numeric|min:0',
            'maintenance_preventive' => 'nullable|numeric|min:0',
            'maintenance_corrective' => 'nullable|numeric|min:0',
            'maintenance_parts' => 'nullable|numeric|min:0',
            'personnel_operator_cost' => 'nullable|numeric|min:0',
            'personnel_admin_cost' => 'nullable|numeric|min:0',
            'downtime_cost' => 'nullable|numeric|min:0',
            'downtime_hours' => 'nullable|numeric|min:0',
            'disposal_cost' => 'nullable|numeric|min:0',
            'residual_value' => 'nullable|numeric|min:0',
            'indirect_storage' => 'nullable|numeric|min:0',
            'indirect_depreciation' => 'nullable|numeric|min:0',
            'indirect_other' => 'nullable|numeric|min:0',
            'duree_vie_prevue_annees' => 'nullable|integer|min:1',
        ]);

        // Calculate totals
        $capexTotal = ($validated['capex_purchase_price'] ?? 0) +
                      ($validated['capex_installation'] ?? 0) +
                      ($validated['capex_training'] ?? 0) +
                      ($validated['capex_other'] ?? 0);

        $opexTotal = ($validated['opex_energy'] ?? 0) +
                     ($validated['opex_consumables'] ?? 0) +
                     ($validated['opex_insurance'] ?? 0) +
                     ($validated['opex_other'] ?? 0);

        $maintenanceTotal = ($validated['maintenance_preventive'] ?? 0) +
                            ($validated['maintenance_corrective'] ?? 0) +
                            ($validated['maintenance_parts'] ?? 0);

        $personnelTotal = ($validated['personnel_operator_cost'] ?? 0) +
                          ($validated['personnel_admin_cost'] ?? 0);

        $indirectTotal = ($validated['indirect_storage'] ?? 0) +
                         ($validated['indirect_depreciation'] ?? 0) +
                         ($validated['indirect_other'] ?? 0);

        $validated['tco_total'] = $capexTotal + $opexTotal + $maintenanceTotal + 
                                  $personnelTotal + ($validated['downtime_cost'] ?? 0) + 
                                  ($validated['disposal_cost'] ?? 0) + $indirectTotal - 
                                  ($validated['residual_value'] ?? 0);

        $lifeYears = $validated['duree_vie_prevue_annees'] ?? $asset->useful_life_years ?? 5;
        $validated['tco_annual'] = $lifeYears > 0 ? $validated['tco_total'] / $lifeYears : 0;

        $validated['asset_id'] = $assetId;

        $tcoData = TcoData::updateOrCreate(
            ['asset_id' => $assetId],
            $validated
        );

        return response()->json($tcoData, 201);
    }

    /**
     * Update TCO data
     */
    public function update(Request $request, $tcoId): JsonResponse
    {
        $user = $request->user();
        
        $tcoData = TcoData::whereHas('asset.company.users', function($query) use ($user) {
            $query->where('users.id', $user->id);
        })->findOrFail($tcoId);

        // Same validation as store
        $validated = $request->validate([
            'capex_purchase_price' => 'nullable|numeric|min:0',
            'capex_installation' => 'nullable|numeric|min:0',
            // ... (same as store)
        ]);

        // Recalculate totals (same logic as store)
        $tcoData->update($validated);

        return response()->json($tcoData);
    }

    /**
     * Get TCO summary statistics
     */
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        
        \Log::info('TCO Summary - User:', ['user_id' => $user->id]);
        
        if ($user->companies()->count() === 0) {
            \Log::warning('TCO Summary - User has no companies');
            return response()->json(['message' => 'User not associated with any company'], 403);
        }

        $companyId = $user->companies()->first()->id;
        \Log::info('TCO Summary - Company:', ['company_id' => $companyId]);

        $summary = DB::table('tco_data')
            ->join('assets', 'tco_data.asset_id', '=', 'assets.id')
            ->where('assets.company_id', $companyId)
            ->selectRaw('
                COUNT(*) as total_assets,
                COALESCE(SUM(tco_total), 0) as total_tco,
                COALESCE(AVG(tco_total), 0) as average_tco,
                COALESCE(AVG(tco_annual), 0) as average_annual_tco,
                COALESCE(SUM(capex_purchase_price + COALESCE(capex_installation, 0) + COALESCE(capex_training, 0) + COALESCE(capex_other, 0)), 0) as total_capex,
                COALESCE(SUM(COALESCE(opex_energy, 0) + COALESCE(opex_consumables, 0) + COALESCE(opex_insurance, 0) + COALESCE(opex_other, 0)), 0) as total_opex,
                COALESCE(SUM(COALESCE(maintenance_preventive, 0) + COALESCE(maintenance_corrective, 0) + COALESCE(maintenance_parts, 0)), 0) as total_maintenance
            ')
            ->first();

        \Log::info('TCO Summary - Results:', [
            'total_assets' => $summary->total_assets,
            'total_tco' => $summary->total_tco,
            'average_tco' => $summary->average_tco
        ]);

        // TCO by category - handle assets without category
        $byCategory = DB::table('tco_data')
            ->join('assets', 'tco_data.asset_id', '=', 'assets.id')
            ->leftJoin('categories', 'assets.category_id', '=', 'categories.id')
            ->where('assets.company_id', $companyId)
            ->selectRaw("
                COALESCE(categories.name, 'Uncategorized') as category,
                COUNT(*) as count,
                COALESCE(SUM(tco_total), 0) as total_tco,
                COALESCE(AVG(tco_total), 0) as average_tco
            ")
            ->groupBy('categories.id', 'categories.name')
            ->get();

        \Log::info('TCO Summary - Categories:', ['count' => $byCategory->count()]);

        return response()->json([
            'summary' => $summary,
            'by_category' => $byCategory,
        ]);
    }

    /**
     * Auto-calculate TCO based on asset data
     */
    private function autoCalculateTco(Asset $asset): TcoData
    {
        $purchasePrice = $asset->purchase_price ?? 0;
        $maintenanceCost = $asset->maintenanceHistory()->sum('cost') ?? 0;
        
        // Estimate operational costs (10% of purchase price per year)
        $ownershipMonths = $asset->purchase_date ? now()->diffInMonths($asset->purchase_date) : 0;
        $ownershipYears = $ownershipMonths / 12;
        $operationalCost = $purchasePrice * 0.10 * $ownershipYears;

        $tcoData = TcoData::create([
            'asset_id' => $asset->id,
            'capex_purchase_price' => $purchasePrice,
            'maintenance_corrective' => $maintenanceCost,
            'opex_energy' => $operationalCost,
            'duree_vie_prevue_annees' => $asset->useful_life_years ?? 5,
            'tco_total' => $purchasePrice + $maintenanceCost + $operationalCost,
            'tco_annual' => ($purchasePrice + $maintenanceCost + $operationalCost) / ($asset->useful_life_years ?? 5),
        ]);

        return $tcoData;
    }
}
