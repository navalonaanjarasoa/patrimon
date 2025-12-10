<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\Company;
use App\Models\MaintenanceSchedule;
use App\Services\DepreciationService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class AssetController extends Controller
{
    protected $depreciationService;

    public function __construct(DepreciationService $depreciationService)
    {
        $this->depreciationService = $depreciationService;
    }

    /**
     * Get all assets for a company
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        
        // Determine roles
        $isSuperAdmin = $user->hasRole('super_admin');
        $isSystemAdmin = $user->hasRole('system_admin'); // new role for global access

        // Si company_id est fourni dans la requête (pour filtrage)
        if ($request->has('company_id') && $request->company_id) {
            $query = Asset::where('company_id', $request->company_id)
                ->with(['category', 'location', 'company', 'assignedUser']);
        }
        // If user is system_admin, show all assets
        elseif ($isSystemAdmin) {
            $query = Asset::with(['category', 'location', 'company', 'assignedUser']);
        }
        // Otherwise (including super_admin standard), restrict to companies of the user
        else {
            // collect company ids the user belongs to
            $companyIds = $user->companies()->pluck('id')->toArray();

            if (empty($companyIds)) {
                // no companies for this user - return empty paginated response
                return response()->json([
                    'data' => [],
                    'total' => 0,
                    'current_page' => 1,
                    'last_page' => 1,
                ]);
            }

            $query = Asset::whereIn('company_id', $companyIds)
                ->with(['category', 'location', 'company', 'assignedUser']);
        }

        // Filters
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'ILIKE', "%{$search}%")
                  ->orWhere('serial_number', 'ILIKE', "%{$search}%");
            });
        }

        $assets = $query->paginate($request->get('per_page', 15));

        return response()->json($assets);
    }

    /**
     * Create a new asset
     */
    public function store(Request $request): JsonResponse
    {
        // Get user's company (fallback to first company if none attached)
        $company = $request->user()->companies()->first();
        
        if (!$company) {
            $company = Company::first();
        }
        
        if (!$company) {
            return response()->json(['message' => 'No company found in the system'], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'asset_tag' => 'nullable|string|max:255',
            'serial_number' => 'nullable|string|unique:assets,serial_number',
            'model' => 'nullable|string|max:255',
            'manufacturer' => 'nullable|string|max:255',
            'supplier' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'category_id' => 'nullable|exists:categories,id',
            'location_id' => 'nullable|exists:locations,id',
            'company_id' => 'nullable|exists:companies,id',
            'assigned_to' => 'nullable|exists:users,id',
            'purchase_date' => 'nullable|date',
            'purchase_price' => 'nullable|numeric|min:0',
            'warranty_expiration' => 'nullable|date',
            'status' => 'required|in:available,in_use,maintenance,retired',
            'condition' => 'required|in:excellent,good,fair,poor',
            'depreciation_method' => 'required|in:linear,declining_balance,units_of_production,none',
            'useful_life_years' => 'nullable|integer|min:1',
            'depreciation_rate' => 'nullable|numeric|min:0|max:100',
            'salvage_value' => 'nullable|numeric|min:0',
            'total_units' => 'nullable|integer|min:0',
            'usage_unit' => 'nullable|in:kilometers,hours,cycles,pages,units',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Utiliser company_id fourni ou celui de l'utilisateur par défaut
        $companyId = $request->company_id ?? $company->id;

        $asset = Asset::create(array_merge(
            $validator->validated(),
            ['company_id' => $companyId]
        ));

        // Créer ou mettre à jour le TCO automatiquement pour le nouvel actif
        \App\Http\Controllers\Api\TcoController::updateTcoOnAssetChange($asset->id);

        // If asset status is 'maintenance', automatically create a maintenance schedule
        if ($asset->status === 'maintenance') {
            MaintenanceSchedule::create([
                'asset_id' => $asset->id,
                'name' => 'Maintenance en cours',
                'title' => 'Maintenance en cours - ' . $asset->name,
                'description' => 'Actif créé avec le statut en maintenance',
                'interval_type' => 'time_based',
                'interval_value' => null,
                'interval_unit' => null,
                'estimated_cost' => 0,
                'is_active' => true,
                'notes' => 'Créé automatiquement lors de l\'ajout de l\'actif',
            ]);
        }

        return response()->json([
            'message' => 'Asset created successfully',
            'asset' => $asset->load(['category', 'location']),
        ], 201);
    }

    /**
     * Get asset details
     */
    public function show(Asset $asset): JsonResponse
    {
        $asset->load(['category', 'location', 'company', 'assignedUser', 'maintenanceSchedules', 'tcoData', 'attachments']);
        
        $depreciation = $this->depreciationService->calculate($asset);
        
        return response()->json([
            'asset' => $asset,
            'depreciation' => $depreciation,
        ]);
    }

    /**
     * Update asset
     */
    public function update(Asset $asset, Request $request): JsonResponse
    {
        // Bloquer la modification si l'actif est en maintenance
        if ($asset->status === 'maintenance') {
            return response()->json([
                'message' => 'Impossible de modifier un actif en maintenance',
                'error' => 'asset_in_maintenance'
            ], 403);
        }
        
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'asset_tag' => 'nullable|string|max:255',
            'serial_number' => 'sometimes|string|unique:assets,serial_number,' . $asset->id,
            'model' => 'nullable|string|max:255',
            'manufacturer' => 'nullable|string|max:255',
            'supplier' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'category_id' => 'nullable|exists:categories,id',
            'location_id' => 'nullable|exists:locations,id',
            'company_id' => 'nullable|exists:companies,id',
            'assigned_to' => 'nullable|exists:users,id',
            'purchase_date' => 'nullable|date',
            'purchase_price' => 'nullable|numeric|min:0',
            'warranty_expiration' => 'nullable|date',
            'status' => 'sometimes|in:available,in_use,maintenance,retired',
            'condition' => 'sometimes|in:excellent,good,fair,poor',
            'units_used' => 'nullable|integer|min:0',
            'current_usage_value' => 'nullable|integer|min:0',
            'useful_life_years' => 'nullable|integer|min:1|max:100',
            'salvage_value' => 'nullable|numeric|min:0',
            'depreciation_method' => 'nullable|in:linear,declining_balance,units_of_production',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $oldStatus = $asset->status;
        $asset->update($validator->validated());

        // Recalculer le TCO si les données de base de l'actif ont changé
        \App\Http\Controllers\Api\TcoController::updateTcoOnAssetChange($asset->id);

        // If status changed to 'maintenance', create a maintenance schedule
        if ($asset->status === 'maintenance' && $oldStatus !== 'maintenance') {
            // Check if there's no active maintenance schedule already
            $existingSchedule = MaintenanceSchedule::where('asset_id', $asset->id)
                ->where('is_active', true)
                ->exists();
            
            if (!$existingSchedule) {
                MaintenanceSchedule::create([
                    'asset_id' => $asset->id,
                    'name' => 'Maintenance en cours',
                    'title' => 'Maintenance en cours - ' . $asset->name,
                    'description' => 'Actif passé en maintenance',
                    'interval_type' => 'time_based',
                    'interval_value' => null,
                    'interval_unit' => null,
                    'estimated_cost' => 0,
                    'is_active' => true,
                    'notes' => 'Créé automatiquement lors du changement de statut',
                ]);
            }
        }

        return response()->json([
            'message' => 'Asset updated successfully',
            'asset' => $asset->load(['category', 'location']),
        ]);
    }

    /**
     * Delete asset
     */
    public function destroy(Asset $asset): JsonResponse
    {
        \Log::info('=== DELETING ASSET ===');
        \Log::info('Asset ID: ' . $asset->id);
        \Log::info('Asset Name: ' . $asset->name);
        
        // Hard delete - permanently remove from database
        $asset->delete();
        
        \Log::info('Asset permanently deleted from database');

        return response()->json([
            'message' => 'Asset deleted successfully'
        ]);
    }

    /**
     * Get depreciation details
     */
    public function depreciation(Asset $asset): JsonResponse
    {
        $current = $this->depreciationService->calculate($asset);
        $schedule = $this->depreciationService->getSchedule($asset);

        return response()->json([
            'current' => $current,
            'schedule' => $schedule,
        ]);
    }

    /**
     * Upload attachment
     */
    public function uploadAttachment(Asset $asset, Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|max:10240', // 10MB max
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $file = $request->file('file');
        $path = $file->store('assets/' . $asset->id, 'public');

        $attachment = $asset->attachments()->create([
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'uploaded_by' => $request->user()->name,
        ]);

        return response()->json([
            'message' => 'File uploaded successfully',
            'attachment' => $attachment,
        ], 201);
    }
}
