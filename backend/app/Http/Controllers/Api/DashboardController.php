<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\MaintenanceSchedule;
use App\Models\MaintenanceHistory;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        $isSuperAdmin = $user->hasRole('super_admin');
        $isAdmin = $user->hasRole('admin');
        
        // Determine company IDs based on role
        $companyIds = [];
        
        if ($isSystemAdmin) {
            // system_admin voit toutes les companies
            $companyIds = null; // null = pas de restriction
        } else {
            // Récupérer les companies du user (super_admin, admin, collaborator)
            $userCompanyIds = $user->companies()->pluck('companies.id')->toArray();
            
            if (empty($userCompanyIds)) {
                // User sans company = pas de données
                return response()->json([
                    'totalAssets' => 0,
                    'assetsInMaintenance' => 0,
                    'dueMaintenance' => 0,
                    'totalValue' => 0,
                    'assetsByCategory' => [],
                    'assetsByStatus' => [],
                    'recentActivities' => [],
                    'maintenanceTrends' => [],
                    'costSummary' => [
                        'total_purchase_cost' => 0,
                        'total_maintenance_cost' => 0,
                        'average_asset_value' => 0,
                    ],
                ]);
            }
            
            // Si company_id fourni dans requête, vérifier que user y a accès
            if ($request->has('company_id') && !empty($request->company_id)) {
                if (in_array($request->company_id, $userCompanyIds)) {
                    $companyIds = [$request->company_id];
                } else {
                    // User n'a pas accès à cette company
                    return response()->json([
                        'message' => 'Unauthorized. You do not have access to this company.'
                    ], 403);
                }
            } else {
                // Pas de filtre spécifique = utiliser toutes les companies du user
                $companyIds = $userCompanyIds;
            }
        }

        // Basic stats - filtrer par companyIds
        $assetsQuery = Asset::query();
        if ($companyIds !== null) {
            $assetsQuery->whereIn('company_id', $companyIds);
        }
        
        $totalAssets = $assetsQuery->count();
        
        $maintenanceQuery = Asset::query();
        if ($companyIds !== null) {
            $maintenanceQuery->whereIn('company_id', $companyIds);
        }
        $assetsInMaintenance = $maintenanceQuery->where('status', 'maintenance')->count();
        
        // Calculate total current value
        $valueQuery = Asset::query();
        if ($companyIds !== null) {
            $valueQuery->whereIn('company_id', $companyIds);
        }
        $assets = $valueQuery->get();
        $totalValue = $assets->sum(function ($asset) {
            return $asset->calculateCurrentValue();
        });

        // Count due maintenance schedules (due within 2 days)
        $dueMaintenance = MaintenanceSchedule::whereHas('asset', function($query) use ($companyIds) {
            if ($companyIds !== null) {
                $query->whereIn('company_id', $companyIds);
            }
        })
        ->whereIn('status', ['pending', 'active'])
        ->where('next_due_date', '<=', now()->addDays(2))
        ->count();

        // Assets by category
        $categoryQuery = DB::table('assets')
            ->join('categories', 'assets.category_id', '=', 'categories.id');
        
        if ($companyIds !== null) {
            $categoryQuery->whereIn('assets.company_id', $companyIds);
        }
        
        $assetsByCategory = $categoryQuery
            ->select('categories.name as category', DB::raw('COUNT(*) as count'))
            ->groupBy('categories.id', 'categories.name')
            ->get()
            ->map(function($item) {
                return [
                    'category' => $item->category,
                    'count' => (int)$item->count
                ];
            });

        // Assets by status
        $statusQuery = Asset::query();
        if ($companyIds !== null) {
            $statusQuery->whereIn('company_id', $companyIds);
        }
        
        $assetsByStatus = $statusQuery
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->get()
            ->map(function($item) {
                return [
                    'status' => $item->status,
                    'count' => $item->count
                ];
            });

        // Recent activities (last 10 maintenance history)
        $recentActivities = MaintenanceHistory::whereHas('asset', function($query) use ($companyIds) {
            if ($companyIds !== null) {
                $query->whereIn('company_id', $companyIds);
            }
        })
        ->with(['asset' => function($query) {
            $query->select('id', 'name');
        }])
        ->orderBy('created_at', 'desc')
        ->limit(10)
        ->get()
        ->map(function($history) {
            return [
                'id' => $history->id,
                'title' => $history->title ?? 'Maintenance',
                'asset_name' => $history->asset->name ?? 'N/A',
                'performed_date' => $history->performed_date ?? $history->created_at->format('Y-m-d'),
                'cost' => $history->actual_cost ?? $history->cost ?? 0,
                'status' => $history->status ?? 'completed',
            ];
        });

        // Maintenance trends (from first to last maintenance)
        $trendQuery = DB::table('maintenance_history')
            ->join('assets', 'maintenance_history.asset_id', '=', 'assets.id');
        
        if ($companyIds !== null) {
            $trendQuery->whereIn('assets.company_id', $companyIds);
        }
        
        // Récupérer la période dynamique (première à dernière maintenance)
        $dateRange = (clone $trendQuery)
            ->selectRaw('MIN(maintenance_history.created_at) as first_date, MAX(maintenance_history.created_at) as last_date')
            ->first();
        
        $maintenanceTrends = $trendQuery
            ->select(
                DB::raw("TO_CHAR(maintenance_history.created_at, 'YYYY-MM-DD') as day"),
                DB::raw('COUNT(*) as count'),
                DB::raw('SUM(COALESCE(maintenance_history.actual_cost, maintenance_history.cost, 0)) as total_cost')
            )
            ->groupBy('day')
            ->orderBy('day', 'asc')
            ->get();
        
        // Ajouter les informations de période à la réponse
        $maintenancePeriod = [
            'first_date' => $dateRange->first_date ? date('Y-m-d', strtotime($dateRange->first_date)) : null,
            'last_date' => $dateRange->last_date ? date('Y-m-d', strtotime($dateRange->last_date)) : null,
        ];

        // Cost summary
        $purchaseCostQuery = Asset::query();
        if ($companyIds !== null) {
            $purchaseCostQuery->whereIn('company_id', $companyIds);
        }
        
        $maintenanceCostQuery = MaintenanceHistory::whereHas('asset', function($query) use ($companyIds) {
            if ($companyIds !== null) {
                $query->whereIn('company_id', $companyIds);
            }
        });
        
        $costSummary = [
            'total_purchase_cost' => $purchaseCostQuery->sum('purchase_price') ?? 0,
            'total_maintenance_cost' => $maintenanceCostQuery->sum(DB::raw('COALESCE(actual_cost, cost, 0)')) ?? 0,
            'average_asset_value' => $totalAssets > 0 ? $totalValue / $totalAssets : 0,
        ];

        return response()->json([
            'totalAssets' => $totalAssets,
            'assetsInMaintenance' => $assetsInMaintenance,
            'dueMaintenance' => $dueMaintenance,
            'totalValue' => round($totalValue, 2),
            'assetsByCategory' => $assetsByCategory,
            'assetsByStatus' => $assetsByStatus,
            'recentActivities' => $recentActivities,
            'maintenanceTrends' => $maintenanceTrends,
            'maintenancePeriod' => $maintenancePeriod,
            'costSummary' => $costSummary,
        ]);
    }
}
