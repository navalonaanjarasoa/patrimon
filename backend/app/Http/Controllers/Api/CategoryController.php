<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        
        // Super admin peut voir toutes les catégories
        if ($user->hasRole('super_admin')) {
            $categories = Category::all();
        } else {
            // Les autres utilisateurs ne voient que les catégories de leur entreprise
            $company = $user->companies()->first();
            $categories = Category::query()
                ->when($company, function($query) use ($company) {
                    return $query->where('company_id', $company->id);
                })
                ->get();
        }

        return response()->json($categories);
    }

    public function show(Category $category): JsonResponse
    {
        return response()->json(['category' => $category]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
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

        $category = Category::create($data);

        return response()->json([
            'message' => 'Category created successfully',
            'category' => $category,
        ], 201);
    }

    public function update(Category $category, Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $category->update($validator->validated());

        return response()->json([
            'message' => 'Category updated successfully',
            'category' => $category,
        ]);
    }

    public function destroy(Category $category): JsonResponse
    {
        \Log::info('=== DELETING CATEGORY ===');
        \Log::info('Category ID: ' . $category->id);
        \Log::info('Category Name: ' . $category->name);
        
        // Hard delete - permanently remove from database
        $category->delete();
        
        \Log::info('Category permanently deleted from database');

        return response()->json([
            'message' => 'Category deleted successfully'
        ]);
    }
}
