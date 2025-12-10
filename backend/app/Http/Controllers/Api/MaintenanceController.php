<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceSchedule;
use App\Models\MaintenanceHistory;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class MaintenanceController extends Controller
{
    public function indexSchedules(Request $request): JsonResponse
    {
        $user = $request->user();
        
        // Determine roles
        $isSuperAdmin = $user->hasRole('super_admin');
        $isSystemAdmin = $user->hasRole('system_admin');

        // If user is system_admin, show all maintenance schedules
        if ($isSystemAdmin) {
            $query = MaintenanceSchedule::with('asset');
        }
        // Otherwise (including super_admin standard), restrict to companies of the user
        else {
            // collect company ids the user belongs to
            $companyIds = $user->companies()->pluck('id')->toArray();

            if (empty($companyIds)) {
                // no companies for this user - return empty response
                return response()->json([]);
            }

            $query = MaintenanceSchedule::whereHas('asset', function($q) use ($companyIds) {
                $q->whereIn('company_id', $companyIds);
            })->with('asset');
        }

        $schedules = $query->get();

        return response()->json($schedules);
    }

    public function showSchedule(Request $request, MaintenanceSchedule $schedule): JsonResponse
    {
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $schedule->load('asset');
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($schedule->asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette maintenance'
                ], 403);
            }
        }
        
        return response()->json(['schedule' => $schedule->load('asset')]);
    }

    public function storeSchedule(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'asset_id' => 'required|exists:assets,id',
            'maintenance_type' => 'required|in:preventive,corrective,inspection',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'scheduled_date' => 'required|date',
            'frequency_days' => 'nullable|integer|min:1',
            'estimated_cost' => 'nullable|numeric|min:0',
            'assigned_to' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        
        // Check if user has access to this asset's company
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $asset = \App\Models\Asset::find($data['asset_id']);
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette entreprise'
                ], 403);
            }
        }

        // Check if asset is already in maintenance
        $asset = \App\Models\Asset::find($data['asset_id']);
        if ($asset && $asset->status === 'maintenance') {
            return response()->json([
                'message' => 'Cet actif est déjà en maintenance. Vous devez d\'abord effectuer (compléter) la maintenance en cours avant d\'en programmer une nouvelle.',
                'errors' => ['asset_id' => ['Cet actif est déjà en maintenance.']]
            ], 422);
        }
        
        // Map frontend fields to backend fields
        $schedule = MaintenanceSchedule::create([
            'asset_id' => $data['asset_id'],
            'name' => $data['title'], // Map title to name field
            'title' => $data['title'], // Also set title field for database
            'description' => $data['description'] ?? null,
            'type' => $data['maintenance_type'], // Map maintenance_type to type
            'interval_type' => 'time_based',
            'interval_value' => $data['frequency_days'] ?? null,
            'interval_unit' => $data['frequency_days'] ? 'days' : null,
            'frequency' => $data['frequency_days'] ? 'custom' : 'once',
            'frequency_value' => $data['frequency_days'] ?? null,
            'next_due_date' => $data['scheduled_date'], // Map scheduled_date to next_due_date
            'estimated_cost' => $data['estimated_cost'] ?? null,
            'assigned_to' => $data['assigned_to'] ?? null,
            'notes' => $data['assigned_to'] ? "Assigné à: {$data['assigned_to']}" : null,
            'is_active' => true,
            'status' => 'active',
        ]);

        // Update asset status to 'maintenance' when maintenance is scheduled
        $asset = \App\Models\Asset::find($data['asset_id']);
        if ($asset && $asset->status !== 'maintenance') {
            $asset->status = 'maintenance';
            $asset->save();
        }

        return response()->json([
            'message' => 'Maintenance schedule created successfully',
            'schedule' => $schedule->load('asset'),
        ], 201);
    }

    public function updateSchedule(MaintenanceSchedule $schedule, Request $request): JsonResponse
    {
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $schedule->load('asset');
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($schedule->asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette maintenance'
                ], 403);
            }
        }
        
        $validator = Validator::make($request->all(), [
            'type' => 'sometimes|in:preventive,corrective,inspection',
            'frequency' => 'sometimes|in:daily,weekly,monthly,quarterly,semi_annual,annual,biennial,custom',
            'frequency_value' => 'nullable|integer|min:1',
            'next_due_date' => 'sometimes|date',
            'description' => 'nullable|string',
            'estimated_cost' => 'nullable|numeric|min:0',
            'assigned_to' => 'nullable|exists:users,id',
            'status' => 'sometimes|in:active,completed,cancelled',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $oldStatus = $schedule->status;
        $schedule->update($validator->validated());

        // If maintenance is marked as completed or cancelled, check if we should restore asset status
        if (in_array($schedule->status, ['completed', 'cancelled']) && $oldStatus !== $schedule->status) {
            $hasOtherActiveMaintenance = MaintenanceSchedule::where('asset_id', $schedule->asset_id)
                ->where('id', '!=', $schedule->id)
                ->where('status', 'active')
                ->where('is_active', true)
                ->exists();
            
            // If no other active maintenance, restore asset status to 'available'
            if (!$hasOtherActiveMaintenance) {
                $asset = \App\Models\Asset::find($schedule->asset_id);
                if ($asset && $asset->status === 'maintenance') {
                    $asset->status = 'available';
                    $asset->save();
                }
            }
        }

        return response()->json([
            'message' => 'Maintenance schedule updated successfully',
            'schedule' => $schedule->load('asset'),
        ]);
    }

    public function destroySchedule(Request $request, MaintenanceSchedule $schedule): JsonResponse
    {
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $schedule->load('asset');
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($schedule->asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette maintenance'
                ], 403);
            }
        }
        
        $assetId = $schedule->asset_id;
        $schedule->delete();
        
        // Check if asset has other active maintenance schedules
        $hasOtherMaintenance = MaintenanceSchedule::where('asset_id', $assetId)
            ->where('is_active', true)
            ->exists();
        
        // If no other active maintenance, restore asset status to 'available'
        if (!$hasOtherMaintenance) {
            $asset = \App\Models\Asset::find($assetId);
            if ($asset && $asset->status === 'maintenance') {
                $asset->status = 'available';
                $asset->save();
            }
        }
        
        return response()->json([
            'message' => 'Maintenance schedule deleted successfully'
        ]);
    }

    public function dueSchedules(Request $request): JsonResponse
    {
        $user = $request->user();
        
        // Determine roles
        $isSystemAdmin = $user->hasRole('system_admin');

        // If user is system_admin, show all due schedules
        if ($isSystemAdmin) {
            $query = MaintenanceSchedule::query();
        }
        // Otherwise, restrict to companies of the user
        else {
            // collect company ids the user belongs to
            $companyIds = $user->companies()->pluck('id')->toArray();

            if (empty($companyIds)) {
                // no companies for this user - return empty response
                return response()->json(['schedules' => []]);
            }

            $query = MaintenanceSchedule::whereHas('asset', function($q) use ($companyIds) {
                $q->whereIn('company_id', $companyIds);
            });
        }

        $schedules = $query
            ->where('status', 'active')
            ->where('next_due_date', '<=', now()->addDays(30))
            ->with('asset')
            ->orderBy('next_due_date')
            ->get();

        return response()->json(['schedules' => $schedules]);
    }

    public function indexHistory(Request $request): JsonResponse
    {
        $user = $request->user();
        
        // Determine roles
        $isSystemAdmin = $user->hasRole('system_admin');

        // If user is system_admin, show all maintenance history
        if ($isSystemAdmin) {
            $query = MaintenanceHistory::with('asset');
        }
        // Otherwise, restrict to companies of the user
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

            $query = MaintenanceHistory::whereHas('asset', function($q) use ($companyIds) {
                $q->whereIn('company_id', $companyIds);
            })->with('asset');
        }

        $history = $query
            ->latest('maintenance_date')
            ->paginate(15);

        return response()->json($history);
    }

    public function storeHistory(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'asset_id' => 'required|exists:assets,id',
            'schedule_id' => 'nullable|exists:maintenance_schedules,id',
            'type' => 'required|in:preventive,corrective,inspection',
            'title' => 'nullable|string|max:255',
            'maintenance_date' => 'required|date',
            'description' => 'nullable|string',
            'performed_by' => 'nullable|string',
            'cost' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        
        // Check if user has access to this asset's company
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $asset = \App\Models\Asset::find($data['asset_id']);
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette entreprise'
                ], 403);
            }
        }
        
        // Map frontend field names to database field names
        if (isset($data['type'])) {
            $data['maintenance_type'] = $data['type'];
            unset($data['type']);
        }
        
        // Map maintenance_date to performed_date for history
        if (isset($data['maintenance_date'])) {
            $data['performed_date'] = $data['maintenance_date'];
            // Keep maintenance_date for backward compatibility
        }
        
        // Map cost to actual_cost for history
        if (isset($data['cost'])) {
            $data['actual_cost'] = $data['cost'];
            // Keep cost for backward compatibility
        }
        
        // Use title for description if description is not provided
        if (empty($data['description']) && !empty($data['title'])) {
            $data['description'] = $data['title'];
        }

        $history = MaintenanceHistory::create($data);

        // Update asset status to 'available' when maintenance is completed
        $asset = \App\Models\Asset::find($data['asset_id']);
        if ($asset && $asset->status === 'maintenance') {
            $asset->status = 'available';
            $asset->save();
        }

        // Update schedule if provided
        if ($request->schedule_id) {
            $schedule = MaintenanceSchedule::find($request->schedule_id);
            if ($schedule) {
                $schedule->updateNextDueDate();
            }
        }

        // Recalculer le TCO de l'actif après ajout de la maintenance
        \App\Http\Controllers\Api\TcoController::recalculateTcoForAsset($data['asset_id']);

        return response()->json([
            'message' => 'Maintenance history created successfully',
            'history' => $history->load('asset'),
        ], 201);
    }

    public function updateHistory(Request $request, $id): JsonResponse
    {
        $history = MaintenanceHistory::find($id);
        
        if (!$history) {
            return response()->json([
                'message' => 'Maintenance history not found'
            ], 404);
        }
        
        // Check if user has access to this history's asset company
        $user = $request->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $asset = \App\Models\Asset::find($history->asset_id);
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette entreprise'
                ], 403);
            }
        }
        
        $validator = Validator::make($request->all(), [
            'type' => 'sometimes|in:preventive,corrective,inspection',
            'title' => 'sometimes|string|max:255',
            'maintenance_date' => 'sometimes|date',
            'description' => 'nullable|string',
            'performed_by' => 'nullable|string',
            'cost' => 'sometimes|numeric|min:0',
            'downtime_hours' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        
        // Map frontend field names to database field names
        if (isset($data['type'])) {
            $data['maintenance_type'] = $data['type'];
            unset($data['type']);
        }
        
        // Map maintenance_date to performed_date for history
        if (isset($data['maintenance_date'])) {
            $data['performed_date'] = $data['maintenance_date'];
        }
        
        // Map cost to actual_cost for history
        if (isset($data['cost'])) {
            $data['actual_cost'] = $data['cost'];
        }

        $history->update($data);

        // Recalculer le TCO après mise à jour de la maintenance
        \App\Http\Controllers\Api\TcoController::recalculateTcoForAsset($history->asset_id);

        return response()->json([
            'message' => 'Maintenance history updated successfully',
            'history' => $history->load('asset'),
        ]);
    }

    public function destroyHistory($id): JsonResponse
    {
        $history = MaintenanceHistory::find($id);
        
        if (!$history) {
            return response()->json([
                'message' => 'Maintenance history not found'
            ], 404);
        }
        
        // Check if user has access to this history's asset company
        $user = request()->user();
        $isSystemAdmin = $user->hasRole('system_admin');
        
        if (!$isSystemAdmin) {
            $asset = \App\Models\Asset::find($history->asset_id);
            $companyIds = $user->companies()->pluck('id')->toArray();
            
            if (!in_array($asset->company_id, $companyIds)) {
                return response()->json([
                    'message' => 'Vous n\'avez pas accès à cette entreprise'
                ], 403);
            }
        }
        
        $assetId = $history->asset_id;
        $history->delete();

        // Recalculer le TCO après suppression de la maintenance
        \App\Http\Controllers\Api\TcoController::recalculateTcoForAsset($assetId);

        return response()->json([
            'message' => 'Maintenance history deleted successfully'
        ]);
    }
}

