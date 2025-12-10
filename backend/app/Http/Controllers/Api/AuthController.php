<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Company;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Register a new user
     */
    public function register(Request $request): JsonResponse
    {
        // Log pour déboguer
        \Log::info('Register request', [
            'role' => $request->role,
            'all_data' => $request->all()
        ]);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'required|in:super_admin,admin',
            // company_name optional for super_admin: will be auto-created if not provided
            'company_name' => 'sometimes|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Interdire l'inscription des collaborateurs via le formulaire public
        if ($request->role === 'collaborator') {
            return response()->json([
                'message' => 'Les collaborateurs ne peuvent pas s\'inscrire directement. Veuillez contacter votre administrateur.'
            ], 403);
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'status' => 'active',
            'role' => $request->role, // ✅ Synchroniser la colonne 'role' avec le rôle choisi
        ]);

        // Assign role using Spatie Permission
        $user->assignRole($request->role);

        // Create company for admin or super_admin.
        if (in_array($request->role, ['admin', 'super_admin'])) {
            // If company_name provided, use it. If role is super_admin and no name provided,
            // auto-create a company named after the user.
            if ($request->filled('company_name')) {
                $companyName = $request->company_name;
            } elseif ($request->role === 'super_admin') {
                $companyName = $user->name . "'s Company";
            } else {
                // admin without company_name: return validation error
                return response()->json(['errors' => ['company_name' => ['Company name is required for admins']]], 422);
            }

            $company = Company::create([
                'name' => $companyName,
                'is_active' => true,
            ]);

            $user->companies()->attach($company->id, ['is_primary' => true]);

            // Create free trial subscription (30 days)
            Subscription::create([
                'user_id' => $user->id,
                'plan_name' => 'Free Trial',
                'plan_type' => 'free',
                'status' => 'trial',
                'start_date' => now(),
                'end_date' => now()->addDays(30),
                'amount' => 0,
                'currency' => 'EUR',
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'User registered successfully',
            'user' => $user->load('companies', 'roles', 'permissions'),
            'token' => $token,
        ], 201);
    }

    /**
     * Login user
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Mot de passe ou email invalide'
            ], 401);
        }

        if ($user->status === 'suspended') {
            return response()->json([
                'message' => 'Account suspended. Please contact administrator.'
            ], 403);
        }

        // Update last login
        $user->update(['last_login_at' => now()]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user' => $user->load('companies', 'subscriptions', 'roles', 'permissions'),
            'token' => $token,
        ]);
    }

    /**
     * Get authenticated user
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()->load('companies', 'subscriptions', 'roles', 'permissions')
        ]);
    }

    /**
     * Logout user
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ]);
    }

    /**
     * Forgot password
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|exists:users,email',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // TODO: Implement password reset email logic
        // For now, just return success

        return response()->json([
            'message' => 'Password reset link sent to your email'
        ]);
    }

    /**
     * Reset password
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|exists:users,email',
            'password' => 'required|string|min:8|confirmed',
            'token' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // TODO: Implement password reset logic with token verification

        return response()->json([
            'message' => 'Password reset successful'
        ]);
    }
}
