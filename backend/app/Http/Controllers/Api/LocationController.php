<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class LocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $company = $request->user()->companies()->first();
        
        $locations = Location::query()
            ->when($company, function($query) use ($company) {
                return $query->where('company_id', $company->id);
            })
            ->get();

        return response()->json($locations);
    }

    public function show(Location $location): JsonResponse
    {
        return response()->json(['location' => $location]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'building' => 'nullable|string',
            'floor' => 'nullable|string',
            'room' => 'nullable|string',
            'company_id' => 'nullable|uuid|exists:companies,id',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        
        // Si aucun company_id n'est fourni, utiliser la première entreprise de l'utilisateur
        if (!isset($data['company_id'])) {
            $company = $request->user()->companies()->first();
            if ($company) {
                $data['company_id'] = $company->id;
            }
        }

        $location = Location::create($data);

        return response()->json([
            'message' => 'Location created successfully',
            'location' => $location,
        ], 201);
    }

    public function update(Location $location, Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'building' => 'nullable|string',
            'floor' => 'nullable|string',
            'room' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $location->update($validator->validated());

        return response()->json([
            'message' => 'Location updated successfully',
            'location' => $location,
        ]);
    }

    public function destroy(Location $location): JsonResponse
    {
        $location->delete();

        return response()->json([
            'message' => 'Location deleted successfully'
        ]);
    }
}
