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
    Route::apiResource('companies', CompanyController::class);
    Route::get('companies/{company}/assets', [CompanyController::class, 'assets']);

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

    // TCO
    Route::get('tco', [TcoController::class, 'index']);
    Route::get('assets/{asset}/tco', [TcoController::class, 'byAsset']);
    Route::post('assets/{asset}/tco', [TcoController::class, 'store']);
    Route::put('tco/{tco}', [TcoController::class, 'update']);
    Route::get('tco/summary', [TcoController::class, 'summary']);

    // Users
    Route::apiResource('users', UserController::class);
    Route::put('users/profile', [UserController::class, 'updateProfile']);
    Route::put('users/password', [UserController::class, 'changePassword']);
});
