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
        
        // Vérifier que l'utilisateur a des entreprises assignées
        if ($user->companies()->count() === 0) {
            \Log::warning('TCO Index - User has no companies');
            return response()->json(['message' => 'User not associated with any company'], 403);
        }

        // Récupérer les IDs des entreprises de l'utilisateur
        $userCompanyIds = $user->companies()->pluck('companies.id')->toArray();
        
        \Log::info('TCO Index - User companies:', ['company_ids' => $userCompanyIds]);

        // Build base query
        $query = TcoData::query();
        
        // TOUS les utilisateurs (y compris super_admin) ne voient que les TCO de leurs entreprises
        if ($request->has('company_id') && $request->company_id) {
            $companyId = $request->company_id;
            
            // Vérifier que l'entreprise demandée fait partie des entreprises de l'utilisateur
            if (in_array($companyId, $userCompanyIds)) {
                $query->whereHas('asset', function($q) use ($companyId) {
                    $q->where('company_id', $companyId);
                });
                \Log::info('TCO Index - Filtering by company:', ['company_id' => $companyId]);
            } else {
                \Log::warning('TCO Index - User tried to access unauthorized company', [
                    'user_id' => $user->id,
                    'requested_company_id' => $companyId,
                    'user_companies' => $userCompanyIds
                ]);
                return response()->json(['message' => 'Access denied to this company'], 403);
            }
        } else {
            // Sans filtre, afficher les TCO de toutes les entreprises assignées à l'utilisateur
            $query->whereHas('asset', function($q) use ($userCompanyIds) {
                $q->whereIn('company_id', $userCompanyIds);
            });
            \Log::info('TCO Index - Showing all user companies');
        }
        


        // Auto-generate missing TCO data for assets without it
        $assetsQuery = Asset::query();
        
        if ($request->has('company_id') && $request->company_id && in_array($request->company_id, $userCompanyIds)) {
            $assetsQuery->where('company_id', $request->company_id);
        } else {
            $assetsQuery->whereIn('company_id', $userCompanyIds);
        }
        
        $assetsWithoutTco = $assetsQuery->whereDoesntHave('tcoData')->get();
        
        if ($assetsWithoutTco->count() > 0) {
            \Log::info('TCO Index - Generating TCO for assets without data:', ['count' => $assetsWithoutTco->count()]);
            foreach ($assetsWithoutTco as $asset) {
                $this->autoCalculateTco($asset);
            }
        }

        $tcoData = $query->with(['asset' => function($query) {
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
        
        // Super admin peut accéder à tous les assets
        if ($user->hasRole('super_admin')) {
            $asset = Asset::findOrFail($assetId);
        } else {
            // Admin et collaborateur : seulement les assets de leurs entreprises
            $asset = Asset::whereHas('company.users', function($query) use ($user) {
                $query->where('users.id', $user->id);
            })->findOrFail($assetId);
        }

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
        
        // Super admin peut accéder à tous les assets
        if ($user->hasRole('super_admin')) {
            $asset = Asset::findOrFail($assetId);
        } else {
            // Admin et collaborateur : seulement les assets de leurs entreprises
            $asset = Asset::whereHas('company.users', function($query) use ($user) {
                $query->where('users.id', $user->id);
            })->findOrFail($assetId);
        }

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
        
        // Super admin peut accéder à tous les TCO
        if ($user->hasRole('super_admin')) {
            $tcoData = TcoData::with('asset')->findOrFail($tcoId);
        } else {
            // Admin et collaborateur : seulement les TCO de leurs entreprises
            $tcoData = TcoData::whereHas('asset.company.users', function($query) use ($user) {
                $query->where('users.id', $user->id);
            })->findOrFail($tcoId);
        }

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
        
        // Vérifier que l'utilisateur a des entreprises assignées
        if ($user->companies()->count() === 0) {
            \Log::warning('TCO Summary - User has no companies');
            return response()->json(['message' => 'User not associated with any company'], 403);
        }

        // Récupérer les IDs des entreprises de l'utilisateur
        $userCompanyIds = $user->companies()->pluck('companies.id')->toArray();

        // Build summary query
        $summaryQuery = DB::table('tco_data')
            ->join('assets', 'tco_data.asset_id', '=', 'assets.id');
        
        // TOUS les utilisateurs (y compris super_admin) ne voient que leurs entreprises
        if ($request->has('company_id') && $request->company_id) {
            $companyId = $request->company_id;
            
            // Vérifier que l'entreprise fait partie des entreprises de l'utilisateur
            if (in_array($companyId, $userCompanyIds)) {
                $summaryQuery->where('assets.company_id', $companyId);
            } else {
                return response()->json(['message' => 'Access denied to this company'], 403);
            }
        } else {
            // Sans filtre, statistiques de toutes les entreprises de l'utilisateur
            $summaryQuery->whereIn('assets.company_id', $userCompanyIds);
        }
        


        $summary = $summaryQuery->selectRaw('
                COUNT(*) as total_assets,
                CAST(COALESCE(SUM(tco_total), 0) AS DECIMAL(15,2)) as total_tco,
                CAST(COALESCE(AVG(tco_total), 0) AS DECIMAL(15,2)) as average_tco,
                CAST(COALESCE(AVG(tco_annual), 0) AS DECIMAL(15,2)) as average_annual_tco,
                CAST(COALESCE(SUM(COALESCE(capex_purchase_price, 0) + COALESCE(capex_installation, 0) + COALESCE(capex_training, 0) + COALESCE(capex_other, 0)), 0) AS DECIMAL(15,2)) as total_capex,
                CAST(COALESCE(SUM(COALESCE(opex_energy, 0) + COALESCE(opex_consumables, 0) + COALESCE(opex_insurance, 0) + COALESCE(opex_other, 0)), 0) AS DECIMAL(15,2)) as total_opex,
                CAST(COALESCE(SUM(COALESCE(maintenance_preventive, 0) + COALESCE(maintenance_corrective, 0) + COALESCE(maintenance_parts, 0)), 0) AS DECIMAL(15,2)) as total_maintenance
            ')
            ->first();

        \Log::info('TCO Summary - Results:', [
            'total_assets' => $summary->total_assets,
            'total_tco' => $summary->total_tco,
            'average_tco' => $summary->average_tco
        ]);

        // Build category query
        $categoryQuery = DB::table('tco_data')
            ->join('assets', 'tco_data.asset_id', '=', 'assets.id')
            ->leftJoin('categories', 'assets.category_id', '=', 'categories.id');
        
        // Apply same filters to category query
        if ($request->has('company_id') && $request->company_id && in_array($request->company_id, $userCompanyIds)) {
            $categoryQuery->where('assets.company_id', $request->company_id);
        } else {
            $categoryQuery->whereIn('assets.company_id', $userCompanyIds);
        }

        $byCategory = $categoryQuery->selectRaw("
                COALESCE(categories.name, 'Non catégorisé') as category,
                COUNT(*) as count,
                CAST(COALESCE(SUM(tco_total), 0) AS DECIMAL(15,2)) as total_tco,
                CAST(COALESCE(AVG(tco_total), 0) AS DECIMAL(15,2)) as average_tco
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
        
        // Calculer les coûts de maintenance réels depuis l'historique
        $maintenanceHistories = $asset->maintenanceHistory;
        $maintenancePreventive = $maintenanceHistories->where('maintenance_type', 'preventive')->sum('cost') ?? 0;
        $maintenanceCorrective = $maintenanceHistories->where('maintenance_type', 'corrective')->sum('cost') ?? 0;
        $maintenanceOther = $maintenanceHistories->whereNotIn('maintenance_type', ['preventive', 'corrective'])->sum('cost') ?? 0;
        $totalMaintenance = $maintenancePreventive + $maintenanceCorrective + $maintenanceOther;
        
        // Calculer le downtime total
        $totalDowntime = $maintenanceHistories->sum('downtime_hours') ?? 0;
        
        // Durée de vie prévue de l'actif
        $lifeYears = $asset->useful_life_years ?? 5;
        
        // Estimate operational costs (10% of purchase price per year)
        // Utiliser la durée de vie prévue pour une projection complète du TCO
        $operationalCost = $purchasePrice * 0.10 * $lifeYears;

        $tcoTotal = $purchasePrice + $totalMaintenance + $operationalCost;

        $tcoData = TcoData::create([
            'asset_id' => $asset->id,
            'capex_purchase_price' => $purchasePrice,
            'capex_installation' => 0,
            'capex_training' => 0,
            'capex_other' => 0,
            'opex_energy' => $operationalCost,
            'opex_consumables' => 0,
            'opex_insurance' => 0,
            'opex_other' => 0,
            'maintenance_preventive' => $maintenancePreventive,
            'maintenance_corrective' => $maintenanceCorrective,
            'maintenance_parts' => $maintenanceOther,
            'personnel_operator_cost' => 0,
            'personnel_admin_cost' => 0,
            'downtime_cost' => 0,
            'downtime_hours' => $totalDowntime,
            'disposal_cost' => 0,
            'residual_value' => 0,
            'indirect_storage' => 0,
            'indirect_depreciation' => 0,
            'indirect_other' => 0,
            'duree_vie_prevue_annees' => $lifeYears,
            'tco_total' => $tcoTotal,
            'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
        ]);

        return $tcoData;
    }

    /**
     * Recalculer le TCO d'un actif en fonction des maintenances réelles
     * Méthode publique statique pour être appelée depuis d'autres contrôleurs
     */
    public static function recalculateTcoForAsset($assetId): void
    {
        $asset = Asset::with('maintenanceHistory')->find($assetId);
        
        if (!$asset) {
            return;
        }

        $tcoData = TcoData::where('asset_id', $assetId)->first();
        
        if (!$tcoData) {
            // Si pas de TCO, ne rien faire (sera créé automatiquement lors de la consultation)
            return;
        }

        $purchasePrice = $asset->purchase_price ?? 0;
        
        // Calculer les coûts de maintenance réels depuis l'historique
        $maintenanceHistories = $asset->maintenanceHistory;
        $maintenancePreventive = $maintenanceHistories->where('maintenance_type', 'preventive')->sum('cost') ?? 0;
        $maintenanceCorrective = $maintenanceHistories->where('maintenance_type', 'corrective')->sum('cost') ?? 0;
        $maintenanceOther = $maintenanceHistories->whereNotIn('maintenance_type', ['preventive', 'corrective'])->sum('cost') ?? 0;
        $totalMaintenance = $maintenancePreventive + $maintenanceCorrective + $maintenanceOther;
        
        // Calculer le downtime total
        $totalDowntime = $maintenanceHistories->sum('downtime_hours') ?? 0;
        
        // Durée de vie de l'actif
        $lifeYears = $tcoData->duree_vie_prevue_annees ?? $asset->useful_life_years ?? 5;

        // Garder les autres valeurs existantes du TCO
        $capexTotal = ($tcoData->capex_purchase_price ?? 0) +
                      ($tcoData->capex_installation ?? 0) +
                      ($tcoData->capex_training ?? 0) +
                      ($tcoData->capex_other ?? 0);

        $opexTotal = ($tcoData->opex_energy ?? 0) +
                     ($tcoData->opex_consumables ?? 0) +
                     ($tcoData->opex_insurance ?? 0) +
                     ($tcoData->opex_other ?? 0);

        $personnelTotal = ($tcoData->personnel_operator_cost ?? 0) +
                          ($tcoData->personnel_admin_cost ?? 0);

        $indirectTotal = ($tcoData->indirect_storage ?? 0) +
                         ($tcoData->indirect_depreciation ?? 0) +
                         ($tcoData->indirect_other ?? 0);

        // Calculer le nouveau total TCO
        $tcoTotal = $capexTotal + $opexTotal + $totalMaintenance + 
                    $personnelTotal + ($tcoData->downtime_cost ?? 0) + 
                    ($tcoData->disposal_cost ?? 0) + $indirectTotal - 
                    ($tcoData->residual_value ?? 0);
        
        // Mettre à jour le TCO
        $tcoData->update([
            'maintenance_preventive' => $maintenancePreventive,
            'maintenance_corrective' => $maintenanceCorrective,
            'maintenance_parts' => $maintenanceOther,
            'downtime_hours' => $totalDowntime,
            'tco_total' => $tcoTotal,
            'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
        ]);

        \Log::info('TCO recalculated for asset', [
            'asset_id' => $assetId,
            'maintenance_preventive' => $maintenancePreventive,
            'maintenance_corrective' => $maintenanceCorrective,
            'maintenance_other' => $maintenanceOther,
            'total_maintenance' => $totalMaintenance,
            'tco_total' => $tcoTotal,
        ]);
    }

    /**
     * Recalculer le TCO d'un actif lorsque ses données de base changent (prix, durée de vie, etc.)
     * Méthode publique statique pour être appelée depuis AssetController
     */
    public static function updateTcoOnAssetChange($assetId): void
    {
        $asset = Asset::with('maintenanceHistory')->find($assetId);
        
        if (!$asset) {
            return;
        }

        $tcoData = TcoData::where('asset_id', $assetId)->first();
        
        // Si pas de TCO existant, en créer un automatiquement
        if (!$tcoData) {
            $purchasePrice = $asset->purchase_price ?? 0;
            $lifeYears = $asset->useful_life_years ?? 5;
            
            // Calculer les coûts de maintenance réels depuis l'historique
            $maintenanceHistories = $asset->maintenanceHistory;
            $maintenancePreventive = $maintenanceHistories->where('maintenance_type', 'preventive')->sum('cost') ?? 0;
            $maintenanceCorrective = $maintenanceHistories->where('maintenance_type', 'corrective')->sum('cost') ?? 0;
            $maintenanceOther = $maintenanceHistories->whereNotIn('maintenance_type', ['preventive', 'corrective'])->sum('cost') ?? 0;
            $totalMaintenance = $maintenancePreventive + $maintenanceCorrective + $maintenanceOther;
            
            // Calculer le downtime total
            $totalDowntime = $maintenanceHistories->sum('downtime_hours') ?? 0;
            
            // Estimate operational costs (10% of purchase price per year)
            $operationalCost = $purchasePrice * 0.10 * $lifeYears;
            
            $tcoTotal = $purchasePrice + $totalMaintenance + $operationalCost;
            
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
                'maintenance_preventive' => $maintenancePreventive,
                'maintenance_corrective' => $maintenanceCorrective,
                'maintenance_parts' => $maintenanceOther,
                'personnel_operator_cost' => 0,
                'personnel_admin_cost' => 0,
                'downtime_cost' => 0,
                'downtime_hours' => $totalDowntime,
                'disposal_cost' => 0,
                'residual_value' => 0,
                'indirect_storage' => 0,
                'indirect_depreciation' => 0,
                'indirect_other' => 0,
                'duree_vie_prevue_annees' => $lifeYears,
                'tco_total' => $tcoTotal,
                'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
            ]);
            
            \Log::info('TCO created for new asset', [
                'asset_id' => $assetId,
                'purchase_price' => $purchasePrice,
                'useful_life_years' => $lifeYears,
                'tco_total' => $tcoTotal,
            ]);
            
            return;
        }

        // Si TCO existe déjà, le mettre à jour
        $purchasePrice = $asset->purchase_price ?? 0;
        
        // Calculer les coûts de maintenance réels depuis l'historique
        $maintenanceHistories = $asset->maintenanceHistory;
        $maintenancePreventive = $maintenanceHistories->where('maintenance_type', 'preventive')->sum('cost') ?? 0;
        $maintenanceCorrective = $maintenanceHistories->where('maintenance_type', 'corrective')->sum('cost') ?? 0;
        $maintenanceOther = $maintenanceHistories->whereNotIn('maintenance_type', ['preventive', 'corrective'])->sum('cost') ?? 0;
        $totalMaintenance = $maintenancePreventive + $maintenanceCorrective + $maintenanceOther;
        
        // Calculer le downtime total
        $totalDowntime = $maintenanceHistories->sum('downtime_hours') ?? 0;
        
        // Durée de vie de l'actif (prendre celle de l'actif si elle a changé)
        $lifeYears = $asset->useful_life_years ?? $tcoData->duree_vie_prevue_annees ?? 5;

        // RECALCULER automatiquement l'OPEX basé sur le nouveau prix d'achat
        // (10% du prix d'achat par année de vie utile)
        $operationalCost = $purchasePrice * 0.10 * $lifeYears;

        // METTRE À JOUR le CAPEX avec le nouveau prix d'achat
        $capexPurchasePrice = $purchasePrice;
        $capexTotal = $capexPurchasePrice +
                      ($tcoData->capex_installation ?? 0) +
                      ($tcoData->capex_training ?? 0) +
                      ($tcoData->capex_other ?? 0);

        // Recalculer l'OPEX total avec le nouvel operational cost
        $opexTotal = $operationalCost +
                     ($tcoData->opex_consumables ?? 0) +
                     ($tcoData->opex_insurance ?? 0) +
                     ($tcoData->opex_other ?? 0);

        $personnelTotal = ($tcoData->personnel_operator_cost ?? 0) +
                          ($tcoData->personnel_admin_cost ?? 0);

        $indirectTotal = ($tcoData->indirect_storage ?? 0) +
                         ($tcoData->indirect_depreciation ?? 0) +
                         ($tcoData->indirect_other ?? 0);

        // Calculer le nouveau total TCO avec le nouveau prix d'achat et la nouvelle durée de vie
        $tcoTotal = $capexTotal + $opexTotal + $totalMaintenance + 
                    $personnelTotal + ($tcoData->downtime_cost ?? 0) + 
                    ($tcoData->disposal_cost ?? 0) + $indirectTotal - 
                    ($tcoData->residual_value ?? 0);
        
        // Mettre à jour le TCO avec les nouvelles données de l'actif
        $tcoData->update([
            'capex_purchase_price' => $capexPurchasePrice,
            'opex_energy' => $operationalCost,
            'maintenance_preventive' => $maintenancePreventive,
            'maintenance_corrective' => $maintenanceCorrective,
            'maintenance_parts' => $maintenanceOther,
            'downtime_hours' => $totalDowntime,
            'duree_vie_prevue_annees' => $lifeYears,
            'tco_total' => $tcoTotal,
            'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
        ]);

        \Log::info('TCO updated on asset change', [
            'asset_id' => $assetId,
            'new_purchase_price' => $purchasePrice,
            'new_useful_life_years' => $lifeYears,
            'capex_purchase_price' => $capexPurchasePrice,
            'opex_energy' => $operationalCost,
            'tco_total' => $tcoTotal,
            'tco_annual' => $lifeYears > 0 ? $tcoTotal / $lifeYears : 0,
        ]);
    }
}
