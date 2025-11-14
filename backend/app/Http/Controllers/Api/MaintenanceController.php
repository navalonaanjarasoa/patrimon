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
        $company = $request->user()->companies()->first();
        if (!$company) {
            $company = Company::first();
            if (!$company) {
                return response()->json([]);
            }
        }

        $schedules = MaintenanceSchedule::whereHas('asset', function($query) use ($company) {
            $query->where('company_id', $company->id);
        })->with('asset')->get();

        return response()->json($schedules);
    }

    public function showSchedule(MaintenanceSchedule $schedule): JsonResponse
    {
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
        
        // Map frontend fields to backend fields
        $schedule = MaintenanceSchedule::create([
            'asset_id' => $data['asset_id'],
            'name' => $data['title'], // Map title to name field
            'title' => $data['title'], // Also set title field for database
            'description' => $data['description'] ?? null,
            'interval_type' => 'time_based',
            'interval_value' => $data['frequency_days'] ?? null,
            'interval_unit' => $data['frequency_days'] ? 'days' : null,
            'estimated_cost' => $data['estimated_cost'] ?? null,
            'notes' => $data['assigned_to'] ? "Assigné à: {$data['assigned_to']}" : null,
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'Maintenance schedule created successfully',
            'schedule' => $schedule->load('asset'),
        ], 201);
    }

    public function updateSchedule(MaintenanceSchedule $schedule, Request $request): JsonResponse
    {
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

        $schedule->update($validator->validated());

        return response()->json([
            'message' => 'Maintenance schedule updated successfully',
            'schedule' => $schedule->load('asset'),
        ]);
    }

    public function destroySchedule(MaintenanceSchedule $schedule): JsonResponse
    {
        $schedule->delete();
        
        return response()->json([
            'message' => 'Maintenance schedule deleted successfully'
        ]);
    }

    public function dueSchedules(Request $request): JsonResponse
    {
        $company = $request->user()->companies()->first();
        if (!$company) {
            $company = Company::first();
            if (!$company) {
                return response()->json(['schedules' => []]);
            }
        }

        $schedules = MaintenanceSchedule::whereHas('asset', function($query) use ($company) {
            $query->where('company_id', $company->id);
        })
        ->where('status', 'active')
        ->where('next_due_date', '<=', now()->addDays(30))
        ->with('asset')
        ->orderBy('next_due_date')
        ->get();

        return response()->json(['schedules' => $schedules]);
    }

    public function indexHistory(Request $request): JsonResponse
    {
        $company = $request->user()->companies()->first();
        if (!$company) {
            $company = Company::first();
            if (!$company) {
                return response()->json([]);
            }
        }

        $history = MaintenanceHistory::whereHas('asset', function($query) use ($company) {
            $query->where('company_id', $company->id);
        })
        ->with('asset')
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
        
        // Map frontend field names to database field names
        if (isset($data['type'])) {
            $data['maintenance_type'] = $data['type'];
            unset($data['type']);
        }
        
        // Use title for description if description is not provided
        if (empty($data['description']) && !empty($data['title'])) {
            $data['description'] = $data['title'];
        }

        $history = MaintenanceHistory::create($data);

        // Update schedule if provided
        if ($request->schedule_id) {
            $schedule = MaintenanceSchedule::find($request->schedule_id);
            if ($schedule) {
                $schedule->updateNextDueDate();
            }
        }

        return response()->json([
            'message' => 'Maintenance history created successfully',
            'history' => $history->load('asset'),
        ], 201);
    }
}
