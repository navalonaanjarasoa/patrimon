<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AssetController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\MaintenanceController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\TcoController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\TranslationController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public routes - Authentication
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('reset-password', [AuthController::class, 'resetPassword']);
});

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::prefix('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });

    // Dashboard
    Route::get('dashboard/stats', [DashboardController::class, 'stats']);

    // Companies
    // Routes spécifiques AVANT apiResource pour éviter les conflits
    Route::get('companies/{company}/assets', [CompanyController::class, 'assets']);
    Route::get('companies/{company}/users', [CompanyController::class, 'users']);
    Route::get('companies/{company}/categories', [CompanyController::class, 'categories']);
    Route::get('companies/{company}/locations', [CompanyController::class, 'locations']);
    Route::apiResource('companies', CompanyController::class);
    
    // Company delegation (SuperAdmin only)
    Route::post('companies/{company}/assign-admin', [CompanyController::class, 'assignAdmin'])
        ->middleware('role:super_admin');
    Route::delete('companies/{company}/remove-admin', [CompanyController::class, 'removeAdmin'])
        ->middleware('role:super_admin');

    // Assets
    Route::apiResource('assets', AssetController::class);
    Route::get('assets/{asset}/depreciation', [AssetController::class, 'depreciation']);
    Route::post('assets/{asset}/attachments', [AssetController::class, 'uploadAttachment']);

    // Categories
    Route::apiResource('categories', CategoryController::class);

    // Locations
    Route::apiResource('locations', LocationController::class);

    // Maintenance
    Route::prefix('maintenance')->group(function () {
        Route::get('schedules', [MaintenanceController::class, 'indexSchedules']);
        Route::post('schedules', [MaintenanceController::class, 'storeSchedule']);
        Route::get('schedules/{schedule}', [MaintenanceController::class, 'showSchedule']);
        Route::put('schedules/{schedule}', [MaintenanceController::class, 'updateSchedule']);
        Route::delete('schedules/{schedule}', [MaintenanceController::class, 'destroySchedule']);
        Route::get('schedules/due', [MaintenanceController::class, 'dueSchedules']);
        
        Route::get('history', [MaintenanceController::class, 'indexHistory']);
        Route::post('history', [MaintenanceController::class, 'storeHistory']);
        Route::put('history/{id}', [MaintenanceController::class, 'updateHistory']);
        Route::delete('history/{id}', [MaintenanceController::class, 'destroyHistory']);
    });

    // Inventory
    Route::prefix('inventory')->group(function () {
        Route::get('campaigns', [InventoryController::class, 'indexCampaigns']);
        Route::post('campaigns', [InventoryController::class, 'storeCampaign']);
        Route::get('campaigns/{campaign}', [InventoryController::class, 'showCampaign']);
        Route::put('campaigns/{campaign}', [InventoryController::class, 'updateCampaign']);
        Route::get('campaigns/{campaign}/report', [InventoryController::class, 'campaignReport']);
        
        Route::post('campaigns/{campaign}/items', [InventoryController::class, 'storeItem']);
        Route::put('items/{item}', [InventoryController::class, 'updateItem']);
    });

    // TCO - IMPORTANT: specific routes BEFORE generic routes
    Route::get('tco/summary', [TcoController::class, 'summary']);
    Route::get('tco', [TcoController::class, 'index']);
    Route::get('assets/{asset}/tco', [TcoController::class, 'byAsset']);
    Route::post('assets/{asset}/tco', [TcoController::class, 'store']);
    Route::put('tco/{tco}', [TcoController::class, 'update']);

    // Users - Tous peuvent voir la liste
    Route::get('users', [UserController::class, 'index']);
    Route::get('users/{user}', [UserController::class, 'show']);
    
    // Users - Seuls SuperAdmin et Admin peuvent créer/modifier/supprimer
    Route::middleware(['role:super_admin,admin'])->group(function () {
        Route::post('users', [UserController::class, 'store']);
        Route::put('users/{user}', [UserController::class, 'update']);
        Route::delete('users/{user}', [UserController::class, 'destroy']);
        Route::post('users/{user}/resend-invite', [UserController::class, 'resendInvite']);
        Route::get('roles-permissions', [UserController::class, 'rolesAndPermissions']);
    });
    
    // SuperAdmin only routes
    Route::middleware(['role:super_admin'])->group(function () {
        Route::post('users/{user}/permissions', [UserController::class, 'assignPermissions']);
    });
    
    // Profile management - All authenticated users
    Route::put('users/profile', [UserController::class, 'updateProfile']);
    Route::put('users/password', [UserController::class, 'changePassword']);

    // Translation routes
    Route::post('translate', [TranslationController::class, 'translate']);
    Route::post('translate/bulk', [TranslationController::class, 'translateBulk']);

    // Debug endpoint to inspect current user, roles and companies (temporary)
    Route::get('debug/me', function (\Illuminate\Http\Request $request) {
        $user = $request->user();
        if (!$user) {
            return response()->json(['user' => null]);
        }

        $roles = $user->roles->pluck('name');
        $companies = $user->companies()->get()->map(function ($c) {
            return ['id' => $c->id, 'name' => $c->name];
        });

        return response()->json([
            'user' => [
                'id' => $user->id,
                'email' => $user->email,
                'name' => $user->name,
            ],
            'roles' => $roles,
            'companies' => $companies,
        ]);
    });
});
