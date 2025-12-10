<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        
        \Log::info('=== DEBUG USER INDEX ===');
        \Log::info('Current User ID: ' . $currentUser->id);
        \Log::info('Current User Name: ' . $currentUser->name);
        \Log::info('Current User Roles: ' . $currentUser->roles->pluck('name')->implode(', '));
        
        // System admin can see all users
        if ($currentUser->hasRole('system_admin')) {
            $users = User::with('roles', 'permissions', 'companies')->get();
            \Log::info('System Admin - Total users: ' . $users->count());
            return response()->json(['users' => $users]);
        }

        // SuperAdmin voit tous les utilisateurs de TOUTES ses entreprises + les utilisateurs non assignés
        if ($currentUser->hasRole('super_admin')) {
            $companies = $currentUser->companies;
            
            \Log::info('SuperAdmin Companies: ' . $companies->pluck('name')->implode(', '));

            if ($companies->isEmpty()) {
                \Log::warning('SuperAdmin has no companies - returning only unassigned users');
                // Retourner les utilisateurs sans entreprise
                $users = User::whereDoesntHave('companies')
                    ->with('roles', 'permissions', 'companies')
                    ->get();
                return response()->json(['users' => $users]);
            }

            // Récupérer tous les utilisateurs de TOUTES les entreprises du SuperAdmin
            $companyIds = $companies->pluck('id');
            
            // IMPORTANT: Inclure les utilisateurs assignés OU non assignés
            $users = User::where(function($query) use ($companyIds) {
                // Utilisateurs dans les entreprises du SuperAdmin
                $query->whereHas('companies', function($subQuery) use ($companyIds) {
                    $subQuery->whereIn('companies.id', $companyIds);
                })
                // OU utilisateurs sans entreprise (non assignés)
                ->orWhereDoesntHave('companies');
            })->with('roles', 'permissions', 'companies')->get();
            
            // Supprimer les doublons (un utilisateur peut être dans plusieurs entreprises)
            $users = $users->unique('id')->values();
            
            \Log::info('SuperAdmin - Total users (including unassigned): ' . $users->count());
            \Log::info('User Names: ' . $users->pluck('name')->implode(', '));

            return response()->json(['users' => $users]);
        }

        // Admin et Collaborateur voient seulement les utilisateurs de leur entreprise + non assignés (sans super_admins)
        $company = $currentUser->companies()->first();
        
        \Log::info('User Company: ' . ($company ? $company->name . ' (ID: ' . $company->id . ')' : 'NONE'));

        if (!$company) {
            \Log::warning('User has no company - returning only unassigned users');
            // Retourner uniquement les utilisateurs sans entreprise
            $users = User::whereDoesntHave('companies')
                ->with('roles', 'permissions', 'companies')
                ->get();
                
            // Filtrer les super_admins
            $users = $users->filter(function($user) {
                return !$user->hasRole('super_admin');
            })->values();
            
            return response()->json(['users' => $users]);
        }

        // Récupérer les utilisateurs de l'entreprise + les utilisateurs non assignés
        $users = User::where(function($query) use ($company) {
            // Utilisateurs dans l'entreprise
            $query->whereHas('companies', function($subQuery) use ($company) {
                $subQuery->where('companies.id', $company->id);
            })
            // OU utilisateurs sans entreprise (non assignés)
            ->orWhereDoesntHave('companies');
        })->with('roles', 'permissions', 'companies')->get();
        
        \Log::info('Users in company BEFORE filter: ' . $users->count());

        // Admins et Collaborateurs ne peuvent pas voir les super_admins
        $users = $users->filter(function($user) {
            return !$user->hasRole('super_admin');
        })->values();
        
        \Log::info('Users AFTER filter: ' . $users->count());

        return response()->json(['users' => $users]);
    }

    public function store(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        
        // Check permissions: super_admin or admin can create users
        if (!$currentUser->hasAnyRole(['super_admin', 'admin'])) {
            return response()->json(['message' => 'Unauthorized. Insufficient permissions to create users.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'role' => 'required|in:super_admin,admin,collaborator',
            'password' => 'required|string|min:8',
            'company_id' => 'required|exists:companies,id',
            'is_active' => 'sometimes|boolean',
            'phone' => 'nullable|string|max:20',
            'position' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Admins cannot create super_admins or admins
        if ($currentUser->hasRole('admin') && in_array($request->role, ['super_admin', 'admin'])) {
            return response()->json(['message' => 'Admins can only create collaborators.'], 403);
        }

        // Vérifier que l'utilisateur a accès à l'entreprise sélectionnée
        // Only system_admin may create users in any company. Other users (including super_admin)
        // can create users only for companies they belong to.
        if (!$currentUser->hasRole('system_admin')) {
            $hasAccessToCompany = $currentUser->companies()->where('companies.id', $request->company_id)->exists();
            if (!$hasAccessToCompany) {
                return response()->json(['message' => 'You do not have access to this company.'], 403);
            }
        }

        $company = Company::findOrFail($request->company_id);

        \Log::info('=== CREATING USER ===');
        \Log::info('Company ID: ' . $company->id);
        \Log::info('Company Name: ' . $company->name);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'status' => $request->is_active ?? true ? 'active' : 'suspended',
            'created_by' => $currentUser->id,
            'role' => $request->role, // ✅ Synchroniser la colonne 'role'
            'phone' => $request->phone,
            'position' => $request->position,
        ]);

        \Log::info('User created with ID: ' . $user->id);

        // Assign role using Spatie Permission
        $user->assignRole($request->role);
        
        \Log::info('Role assigned: ' . $request->role);
        
        $user->companies()->attach($company->id);
        
        \Log::info('User attached to company');
        \Log::info('User companies count: ' . $user->companies()->count());

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user->load('roles', 'permissions', 'companies'),
        ], 201);
    }

    public function show(Request $request, User $user): JsonResponse
    {
        $currentUser = $request->user();
        
        // system_admin can view any user
        if ($currentUser->hasRole('system_admin')) {
            return response()->json(['user' => $user->load('companies', 'roles', 'permissions')]);
        }

        // Prevent viewing other super_admins
        if ($user->hasRole('super_admin') && $currentUser->id !== $user->id) {
            return response()->json(['message' => 'Unauthorized. Cannot view this user.'], 403);
        }

        // Otherwise ensure both users share a company
        $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
        if (!$shared) {
            return response()->json(['message' => 'Unauthorized. Cannot view this user.'], 403);
        }

        return response()->json(['user' => $user->load('companies', 'roles', 'permissions')]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $currentUser = $request->user();
        
        // Check permissions: only system_admin, super_admin or admin can update users
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json(['message' => 'Unauthorized. Insufficient permissions to update users.'], 403);
        }

        // system_admin can update anyone
        if ($currentUser->hasRole('system_admin')) {
            // continue
        } else {
            // Super_admin peut modifier les utilisateurs sans entreprise OU dans ses entreprises
            if ($currentUser->hasRole('super_admin')) {
                // Vérifier si l'utilisateur cible n'a pas d'entreprise (non assigné)
                $userHasNoCompany = $user->companies()->count() === 0;
                
                if (!$userHasNoCompany) {
                    // Si l'utilisateur a une entreprise, vérifier qu'elle est partagée
                    $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
                    if (!$shared) {
                        return response()->json(['message' => 'Unauthorized. Cannot update a user outside your companies.'], 403);
                    }
                }
                // Si l'utilisateur n'a pas d'entreprise, le super_admin peut le modifier
            } else {
                // Pour les admins, vérifier strictement le partage d'entreprise
                $userHasNoCompany = $user->companies()->count() === 0;
                
                if ($userHasNoCompany) {
                    // Les admins peuvent modifier les utilisateurs sans entreprise
                    // (pour pouvoir les réassigner)
                } else {
                    // L'utilisateur a une entreprise, vérifier qu'elle est partagée
                    $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
                    if (!$shared) {
                        return response()->json(['message' => 'Unauthorized. Cannot update a user outside your companies.'], 403);
                    }
                }
            }

            // Prevent non-system_admins from updating other super_admins
            if ($user->hasRole('super_admin') && $currentUser->id !== $user->id) {
                return response()->json(['message' => 'Unauthorized. Cannot update this user.'], 403);
            }

            // Admins cannot update other admins or super_admins
            if ($currentUser->hasRole('admin') && $user->hasAnyRole(['super_admin', 'admin'])) {
                return response()->json(['message' => 'Unauthorized. Cannot update this user.'], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:users,email,' . $user->id,
            'password' => 'sometimes|string|min:8',
            'role' => 'sometimes|in:super_admin,admin,collaborator',
            'status' => 'sometimes|in:active,invited,suspended',
            'phone' => 'nullable|string',
            'position' => 'nullable|string',
            'company_id' => 'sometimes|exists:companies,id',
            'is_active' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Admins cannot assign super_admin or admin roles
        if ($request->has('role') && $currentUser->hasRole('admin') && in_array($request->role, ['super_admin', 'admin'])) {
            return response()->json(['message' => 'Admins cannot assign super_admin or admin roles.'], 403);
        }

        $data = $validator->validated();
        $newRole = null;
        $newCompanyId = null;
        
        // Handle role change
        if (isset($data['role'])) {
            $newRole = $data['role'];
            unset($data['role']);
        }
        
        // Handle company change
        if (isset($data['company_id'])) {
            $newCompanyId = $data['company_id'];
            unset($data['company_id']);
        }
        
        // Handle is_active to status conversion
        if (isset($data['is_active'])) {
            $data['status'] = $data['is_active'] ? 'active' : 'suspended';
            unset($data['is_active']);
        }
        
        // Handle password hashing
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }
        
        \Log::info('=== UPDATING USER ===');
        \Log::info('User ID: ' . $user->id);
        \Log::info('Data to update: ' . json_encode($data));
        
        $user->update($data);
        
        \Log::info('User updated successfully');
        \Log::info('User phone: ' . $user->phone);
        \Log::info('User position: ' . $user->position);

        // Update role using Spatie Permission
        if ($newRole) {
            $user->syncRoles([$newRole]);
            // ✅ Synchroniser la colonne 'role' avec le nouveau rôle
            $user->update(['role' => $newRole]);
        }
        
        // Update company association
        if ($newCompanyId) {
            // Vérifier l'accès à l'entreprise cible
            // Only system_admin may move users between arbitrary companies.
            if (!$currentUser->hasRole('system_admin')) {
                $hasAccessToCompany = $currentUser->companies()->where('companies.id', $newCompanyId)->exists();
                if (!$hasAccessToCompany) {
                    return response()->json(['message' => 'You do not have access to this company.'], 403);
                }
            }
            
            $user->companies()->sync([$newCompanyId]);
        }

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user->load('roles', 'permissions', 'companies'),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $currentUser = $request->user();
        
        // Check permissions: only system_admin, super_admin or admin can delete users
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json(['message' => 'Unauthorized. Insufficient permissions to delete users.'], 403);
        }

        if ($currentUser->hasRole('system_admin')) {
            // allowed
        } else {
            // Ensure both users share a company
            $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
            if (!$shared) {
                return response()->json(['message' => 'Unauthorized. Cannot delete a user outside your companies.'], 403);
            }

            // Prevent non-system_admins from deleting super_admins
            if ($user->hasRole('super_admin') && $currentUser->id !== $user->id) {
                return response()->json(['message' => 'Unauthorized. Cannot delete this user.'], 403);
            }

            // Admins cannot delete admins or super_admins
            if ($currentUser->hasRole('admin') && $user->hasAnyRole(['super_admin', 'admin'])) {
                return response()->json(['message' => 'Unauthorized. Cannot delete this user.'], 403);
            }
        }

        // Prevent self-deletion
        if ($currentUser->id === $user->id) {
            return response()->json(['message' => 'Cannot delete your own account.'], 403);
        }

        \Log::info('=== DELETING USER ===');
        \Log::info('User ID: ' . $user->id);
        \Log::info('User Name: ' . $user->name);
        
        // Hard delete - permanently remove from database
        $user->delete();
        
        \Log::info('User permanently deleted from database');

        return response()->json([
            'message' => 'User deleted successfully'
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'phone' => 'nullable|string',
            'position' => 'nullable|string',
            'avatar_url' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user->update($validator->validated());

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => $user,
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'current_password' => 'required',
            'new_password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = $request->user();

        if (!Hash::check($request->current_password, $user->password)) {
            return response()->json(['message' => 'Current password is incorrect'], 422);
        }

        $user->update([
            'password' => Hash::make($request->new_password)
        ]);

        return response()->json([
            'message' => 'Password changed successfully'
        ]);
    }

    public function resendInvite(Request $request, User $user): JsonResponse
    {
        $currentUser = $request->user();
        
        // Check permissions: only system_admin, super_admin or admin can resend invites
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json(['message' => 'Unauthorized. Insufficient permissions to resend invitations.'], 403);
        }

        if (!$currentUser->hasRole('system_admin')) {
            // Ensure same company
            $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
            if (!$shared) {
                return response()->json(['message' => 'Unauthorized. Cannot resend invitation for this user.'], 403);
            }

            // Admins cannot resend invites to super_admins or admins
            if ($currentUser->hasRole('admin') && $user->hasAnyRole(['super_admin', 'admin'])) {
                return response()->json(['message' => 'Unauthorized. Cannot resend invitation for this user.'], 403);
            }
        }

        // TODO: Implement email invitation logic

        return response()->json([
            'message' => 'Invitation sent successfully'
        ]);
    }

    /**
     * Assign permissions to a user (SuperAdmin only)
     */
    public function assignPermissions(Request $request, User $user): JsonResponse
    {
        // Only system_admin or a super_admin of the same company can assign permissions
        if (!$request->user()->hasRole('system_admin')) {
            $currentUser = $request->user();
            // ensure current user belongs to at least one of the target user's companies
            $shared = $currentUser->companies()->whereIn('companies.id', $user->companies()->pluck('companies.id'))->exists();
            if (!$shared || !$currentUser->hasRole('super_admin')) {
                return response()->json(['message' => 'Unauthorized. Only system_admin or company SuperAdmin can assign permissions.'], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'permissions' => 'required|array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user->syncPermissions($request->permissions);

        return response()->json([
            'message' => 'Permissions assigned successfully',
            'user' => $user->load('roles', 'permissions'),
        ]);
    }

    /**
     * Get all available roles and permissions (for UI dropdowns)
     */
    public function rolesAndPermissions(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        
        // Vérifier que l'utilisateur est au moins Admin
        if (!$currentUser->hasAnyRole(['system_admin', 'super_admin', 'admin'])) {
            return response()->json(['message' => 'Unauthorized. Insufficient permissions.'], 403);
        }
        
        $roles = \Spatie\Permission\Models\Role::with('permissions')->get();
        $permissions = \Spatie\Permission\Models\Permission::all();

        // Filter roles based on current user's role
        // Only system_admin can see the super_admin role in the UI role dropdown
        if (!$currentUser->hasRole('system_admin')) {
            $roles = $roles->filter(function($role) {
                return $role->name !== 'super_admin';
            })->values();
        }

        return response()->json([
            'roles' => $roles,
            'permissions' => $permissions,
        ]);
    }
}
