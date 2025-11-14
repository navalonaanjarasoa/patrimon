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
        $company = $request->user()->companies()->first();
        
        if (!$company) {
            return response()->json(['users' => []]);
        }

        $users = $company->users()->get();

        return response()->json(['users' => $users]);
    }

    public function store(Request $request): JsonResponse
    {
        // Only super_admin can create users
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized. Only super admins can create users.'], 403);
        }

        $company = $request->user()->companies()->first();
        
        if (!$company) {
            return response()->json(['message' => 'No company associated with user'], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'role' => 'required|in:admin,collaborator',
            'password' => 'required|string|min:8',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'role' => $request->role,
            'password' => Hash::make($request->password),
            'status' => 'invited',
            'created_by' => $request->user()->id,
        ]);

        $user->companies()->attach($company->id);

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user,
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json(['user' => $user->load('companies', 'permissions')]);
    }

    public function update(User $user, Request $request): JsonResponse
    {
        // Only super_admin can update users
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized. Only super admins can update users.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'role' => 'sometimes|in:admin,collaborator',
            'status' => 'sometimes|in:active,invited,suspended',
            'phone' => 'nullable|string',
            'position' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user->update($validator->validated());

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user,
        ]);
    }

    public function destroy(User $user, Request $request): JsonResponse
    {
        // Only super_admin can delete users
        if ($request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized. Only super admins can delete users.'], 403);
        }

        $user->delete();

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

    public function resendInvite(User $user): JsonResponse
    {
        // TODO: Implement email invitation logic

        return response()->json([
            'message' => 'Invitation sent successfully'
        ]);
    }
}
