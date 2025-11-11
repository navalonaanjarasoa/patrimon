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
        
        // Get user's primary company or first company
        $company = $user->companies()->wherePivot('is_primary', true)->first() 
                   ?? $user->companies()->first();

        if (!$company) {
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

        $companyId = $company->id;

        // Basic stats
        $totalAssets = Asset::where('company_id', $companyId)->count();
        $assetsInMaintenance = Asset::where('company_id', $companyId)
            ->where('status', 'maintenance')
            ->count();
        
        // Calculate total current value
        $assets = Asset::where('company_id', $companyId)->get();
        $totalValue = $assets->sum(function ($asset) {
            return $asset->calculateCurrentValue();
        });

        // Count due maintenance schedules
        $dueMaintenance = MaintenanceSchedule::whereHas('asset', function($query) use ($companyId) {
            $query->where('company_id', $companyId);
        })
        ->where('status', 'pending')
        ->where('next_due_date', '<=', now())
        ->count();

        // Assets by category
        $assetsByCategory = DB::table('assets')
            ->join('categories', 'assets.category_id', '=', 'categories.id')
            ->where('assets.company_id', $companyId)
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
        $assetsByStatus = Asset::where('company_id', $companyId)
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
        $recentActivities = MaintenanceHistory::whereHas('asset', function($query) use ($companyId) {
            $query->where('company_id', $companyId);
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

        // Maintenance trends (last 6 months)
        $maintenanceTrends = DB::table('maintenance_history')
            ->join('assets', 'maintenance_history.asset_id', '=', 'assets.id')
            ->where('assets.company_id', $companyId)
            ->where('maintenance_history.created_at', '>=', now()->subMonths(6))
            ->select(
                DB::raw("TO_CHAR(maintenance_history.created_at, 'YYYY-MM') as month"),
                DB::raw('COUNT(*) as count'),
                DB::raw('SUM(COALESCE(maintenance_history.actual_cost, maintenance_history.cost, 0)) as total_cost')
            )
            ->groupBy('month')
            ->orderBy('month', 'asc')
            ->get();

        // Cost summary
        $costSummary = [
            'total_purchase_cost' => Asset::where('company_id', $companyId)->sum('purchase_price') ?? 0,
            'total_maintenance_cost' => MaintenanceHistory::whereHas('asset', function($query) use ($companyId) {
                $query->where('company_id', $companyId);
            })->sum(DB::raw('COALESCE(actual_cost, cost, 0)')) ?? 0,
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
            'costSummary' => $costSummary,
        ]);
    }
}
