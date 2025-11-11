<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryCampaign;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class InventoryController extends Controller
{
    public function campaigns(Company $company): JsonResponse
    {
        $campaigns = $company->inventoryCampaigns()->with('items')->latest()->get();
        return response()->json(['campaigns' => $campaigns]);
    }

    public function storeCampaign(Request $request): JsonResponse
    {
        // TODO: Implement campaign creation
        return response()->json(['message' => 'Not implemented yet'], 501);
    }

    public function showCampaign(InventoryCampaign $campaign): JsonResponse
    {
        return response()->json(['campaign' => $campaign->load('items.asset')]);
    }

    public function updateCampaign(InventoryCampaign $campaign, Request $request): JsonResponse
    {
        // TODO: Implement campaign update
        return response()->json(['message' => 'Not implemented yet'], 501);
    }

    public function storeItem(InventoryCampaign $campaign, Request $request): JsonResponse
    {
        // TODO: Implement item creation
        return response()->json(['message' => 'Not implemented yet'], 501);
    }

    public function updateItem($itemId, Request $request): JsonResponse
    {
        // TODO: Implement item update
        return response()->json(['message' => 'Not implemented yet'], 501);
    }

    public function report(InventoryCampaign $campaign): JsonResponse
    {
        // TODO: Generate inventory report
        return response()->json(['report' => []]);
    }
}
