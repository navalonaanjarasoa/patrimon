<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class CompanyController extends Controller
{
    /**
     * List companies
     * - SuperAdmin: Voir toutes les entreprises
     * - Admin: Voir ses entreprises
     * - Collaborator: Voir ses entreprises
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        // System admin sees all companies
        if ($user->hasRole('system_admin')) {
            $companies = Company::with('users')->withCount('users')->get();
        } else {
            // SuperAdmin, Admin and Collaborator see only their companies
            $companies = $user->companies()->withCount('users')->get();
        }

        return response()->json(['companies' => $companies]);
    }

    /**
     * Create a new company
     * - SuperAdmin: Peut créer toutes les entreprises
     * - Admin: Peut créer UNE entreprise et y est automatiquement rattaché
     * - Collaborator: Interdit (403)
     */
    public function store(Request $request): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier les permissions
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json([
                'message' => 'Unauthorized. Only system_admin, SuperAdmin and Admin can create companies.'
            ], 403);
        }

        // Admin ne peut créer qu'une seule entreprise
        if ($currentUser->hasRole('admin') && !$currentUser->hasRole('super_admin')) {
            $existingCompaniesCount = $currentUser->companies()->count();
            if ($existingCompaniesCount > 0) {
                return response()->json([
                    'message' => 'Unauthorized. Admin can only create one company. You already have a company.',
                    'existing_companies' => $currentUser->companies()->pluck('name')
                ], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255|unique:companies,name',
            'description' => 'nullable|string',
            'address' => 'nullable|string',
            'tax_id' => 'nullable|string|unique:companies,tax_id',
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB max
            'logo_url' => 'nullable|string|url',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        try {
            $data = $validator->validated();
            
            // Gérer l'upload du logo
            if ($request->hasFile('logo')) {
                $logo = $request->file('logo');
                $filename = time() . '_' . $logo->getClientOriginalName();
                $path = $logo->storeAs('logos', $filename, 'public');
                $data['logo_url'] = '/storage/' . $path;
            }
            
            $company = Company::create(array_merge(
                $data,
                ['is_active' => $request->input('is_active', true)]
            ));

            // Rattacher l'utilisateur créateur à l'entreprise
            $company->users()->attach($currentUser->id, [
                'is_primary' => true
            ]);

            return response()->json([
                'message' => 'Company created successfully',
                'company' => $company->load('users'),
            ], 201);
        } catch (\Exception $e) {
            \Log::error('Error creating company: ' . $e->getMessage());
            return response()->json([
                'message' => 'Failed to create company. Please check your input and try again.',
                'error' => config('app.debug') ? $e->getMessage() : 'An error occurred'
            ], 500);
        }
    }

    /**
     * Show a specific company
     * - SuperAdmin: Voir toutes les entreprises
     * - Admin/Collaborator: Voir uniquement leurs entreprises
     */
    public function show(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();
        // System admin can view any company
        if (!$currentUser->hasRole('system_admin')) {
            // For non-system admins (including super_admin), verify user belongs to this company
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You do not have access to this company.'
                ], 403);
            }
        }

        return response()->json([
            'company' => $company->load(['users.roles', 'assets', 'categories', 'locations'])
        ]);
    }

    /**
     * Update a company
     * - SuperAdmin: Peut modifier toutes les entreprises
     * - Admin: Peut modifier uniquement son entreprise
     * - Collaborator: Interdit (403)
     */
    public function update(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier les permissions: only system_admin, super_admin or admin can update
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json([
                'message' => 'Unauthorized. Only system_admin, SuperAdmin and Admin can update companies.'
            ], 403);
        }

        // For non-system_admin, ensure the user belongs to this company before updating
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You can only update companies you belong to.'
                ], 403);
            }
        }

        // Debug: log what we're receiving
        \Log::info('Company Update Request', [
            'company_id' => $company->id,
            'request_all' => $request->all(),
            'has_file' => $request->hasFile('logo'),
            'content_type' => $request->header('Content-Type')
        ]);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255|unique:companies,name,' . $company->id,
            'description' => 'nullable|string',
            'address' => 'nullable|string',
            'tax_id' => 'nullable|string|unique:companies,tax_id,' . $company->id,
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB max
            'logo_url' => 'nullable|string|url',
            'is_active' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            \Log::error('Company Update Validation Failed', [
                'errors' => $validator->errors()->toArray()
            ]);
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        
        // Gérer l'upload du logo
        if ($request->hasFile('logo')) {
            // Supprimer l'ancien logo si existe
            if ($company->logo_url && str_starts_with($company->logo_url, '/storage/')) {
                $oldPath = str_replace('/storage/', '', $company->logo_url);
                \Storage::disk('public')->delete($oldPath);
            }
            
            $logo = $request->file('logo');
            $filename = time() . '_' . $logo->getClientOriginalName();
            $path = $logo->storeAs('logos', $filename, 'public');
            $data['logo_url'] = '/storage/' . $path;
        }

        $company->update($data);

        return response()->json([
            'message' => 'Company updated successfully',
            'company' => $company->load('users'),
        ]);
    }

    /**
     * Delete a company
     * - SuperAdmin: Peut supprimer toutes les entreprises
     * - Admin: Interdit (ne peut pas supprimer son entreprise)
     * - Collaborator: Interdit (403)
     */
    public function destroy(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Only system_admin or a SuperAdmin of the company can delete it
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->hasRole('super_admin') || !$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. Only system_admin or a SuperAdmin of this company can delete it.'
                ], 403);
            }
        }

        // Vérifier s'il y a des actifs liés
        $assetsCount = $company->assets()->count();
        if ($assetsCount > 0) {
            return response()->json([
                'message' => "Cannot delete company. It has {$assetsCount} assets. Please reassign or delete them first.",
                'assets_count' => $assetsCount
            ], 422);
        }

        // Détacher tous les utilisateurs
        $company->users()->detach();

        \Log::info('=== DELETING COMPANY ===');
        \Log::info('Company ID: ' . $company->id);
        \Log::info('Company Name: ' . $company->name);
        
        // Hard delete - permanently remove from database
        $company->delete();
        
        \Log::info('Company permanently deleted from database');

        return response()->json([
            'message' => 'Company deleted successfully'
        ]);
    }

    public function assets(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier l'accès à l'entreprise: system_admin can access any, others must belong
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You do not have access to this company.'
                ], 403);
            }
        }

        $assets = $company->assets()->with(['category', 'location'])->get();

        return response()->json(['assets' => $assets]);
    }

    /**
     * Assign an Admin to manage a company (SuperAdmin only)
     * Permet au SuperAdmin de déléguer la gestion d'une entreprise à un Admin
     */
    public function assignAdmin(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Only system_admin or a SuperAdmin of the company can assign admins
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->hasRole('super_admin') || !$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. Only system_admin or a SuperAdmin of this company can assign admins.'
                ], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'user_id' => 'required|uuid|exists:users,id',
            'is_primary' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $userId = $request->input('user_id');
        $isPrimary = $request->input('is_primary', false);

        // Vérifier que l'utilisateur a le rôle admin
        $user = \App\Models\User::findOrFail($userId);
        if (!$user->hasRole('admin')) {
            return response()->json([
                'message' => 'User must have admin role to be assigned to a company.',
                'user_role' => $user->roles->pluck('name')
            ], 422);
        }

        // Vérifier si l'utilisateur est déjà assigné à cette entreprise
        if ($company->users()->where('user_id', $userId)->exists()) {
            return response()->json([
                'message' => 'User is already assigned to this company.'
            ], 422);
        }

        // Attacher l'utilisateur à l'entreprise
        $company->users()->attach($userId, ['is_primary' => $isPrimary]);

        return response()->json([
            'message' => 'Admin assigned to company successfully',
            'company' => $company->load('users.roles')
        ]);
    }

    /**
     * Remove an Admin from a company (SuperAdmin only)
     * Permet au SuperAdmin de retirer un Admin d'une entreprise
     */
    public function removeAdmin(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Only system_admin or a SuperAdmin of the company can remove admins
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->hasRole('super_admin') || !$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. Only system_admin or a SuperAdmin of this company can remove admins.'
                ], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'user_id' => 'required|uuid|exists:users,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $userId = $request->input('user_id');

        // Vérifier si l'utilisateur est assigné à cette entreprise
        if (!$company->users()->where('user_id', $userId)->exists()) {
            return response()->json([
                'message' => 'User is not assigned to this company.'
            ], 422);
        }

        // Détacher l'utilisateur de l'entreprise
        $company->users()->detach($userId);

        return response()->json([
            'message' => 'Admin removed from company successfully',
            'company' => $company->load('users.roles')
        ]);
    }

    /**
     * List all users assigned to a company
     */
    public function users(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier l'accès à l'entreprise: system_admin can access any, others must belong
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You do not have access to this company.'
                ], 403);
            }
        }

        $users = $company->users()
            ->with('roles', 'permissions')
            ->withPivot('is_primary')
            ->get();

        return response()->json([
            'users' => $users
        ]);
    }

    /**
     * List all categories of a company
     */
    public function categories(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier l'accès à l'entreprise: system_admin can access any, others must belong
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You do not have access to this company.'
                ], 403);
            }
        }

        $categories = $company->categories()->get();

        return response()->json([
            'categories' => $categories
        ]);
    }

    /**
     * List all locations of a company
     */
    public function locations(Request $request, Company $company): JsonResponse
    {
        $currentUser = $request->user();

        // Vérifier l'accès à l'entreprise: system_admin can access any, others must belong
        if (!$currentUser->hasRole('system_admin')) {
            if (!$currentUser->companies->contains($company->id)) {
                return response()->json([
                    'message' => 'Unauthorized. You do not have access to this company.'
                ], 403);
            }
        }

        $locations = $company->locations()->get();

        return response()->json([
            'locations' => $locations
        ]);
    }
}
