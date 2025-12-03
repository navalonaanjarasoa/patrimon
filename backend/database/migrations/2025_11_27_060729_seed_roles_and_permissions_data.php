<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Create permissions
        $permissions = [
            // User management
            'view users', 'create users', 'edit users', 'delete users', 'manage roles',
            
            // Asset management
            'view assets', 'create assets', 'edit assets', 'delete assets', 'export assets',
            
            // Category management
            'view categories', 'create categories', 'edit categories', 'delete categories',
            
            // Location management
            'view locations', 'create locations', 'edit locations', 'delete locations',
            
            // Maintenance management
            'view maintenance', 'create maintenance', 'edit maintenance', 'delete maintenance', 'assign maintenance',
            
            // Inventory management
            'view inventory', 'create inventory', 'edit inventory', 'delete inventory',
            
            // TCO management
            'view tco', 'create tco', 'edit tco', 'delete tco',
            
            // Company management
            'view companies', 'create companies', 'edit companies', 'delete companies',
            
            // Reports
            'view reports', 'export reports',
            
            // Settings
            'view settings', 'edit settings',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        // Create roles and assign permissions
        
        // SuperAdmin - Full access
        $superAdmin = Role::firstOrCreate(['name' => 'super_admin', 'guard_name' => 'web']);
        $superAdmin->givePermissionTo(Permission::all());
        
        // Admin - Manage team and internal data
        $admin = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $admin->givePermissionTo([
            'view users', 'create users', 'edit users',
            'view assets', 'create assets', 'edit assets', 'delete assets', 'export assets',
            'view categories', 'create categories', 'edit categories', 'delete categories',
            'view locations', 'create locations', 'edit locations', 'delete locations',
            'view maintenance', 'create maintenance', 'edit maintenance', 'delete maintenance', 'assign maintenance',
            'view inventory', 'create inventory', 'edit inventory', 'delete inventory',
            'view tco', 'create tco', 'edit tco', 'delete tco',
            'view companies',
            'view reports', 'export reports',
            'view settings',
        ]);
        
        // Collaborator - Limited access
        $collaborator = Role::firstOrCreate(['name' => 'collaborator', 'guard_name' => 'web']);
        $collaborator->givePermissionTo([
            'view assets', 'create assets', 'edit assets',
            'view categories', 'view locations',
            'view maintenance', 'create maintenance', 'edit maintenance',
            'view inventory',
            'view tco',
            'view reports',
        ]);

        // System Admin - Global access (optional)
        $systemAdmin = Role::firstOrCreate(['name' => 'system_admin', 'guard_name' => 'web']);
        $systemAdmin->givePermissionTo(Permission::all());
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remove all roles and permissions
        Role::whereIn('name', ['super_admin', 'admin', 'collaborator', 'system_admin'])->delete();
        Permission::whereIn('name', [
            'view users', 'create users', 'edit users', 'delete users', 'manage roles',
            'view assets', 'create assets', 'edit assets', 'delete assets', 'export assets',
            'view categories', 'create categories', 'edit categories', 'delete categories',
            'view locations', 'create locations', 'edit locations', 'delete locations',
            'view maintenance', 'create maintenance', 'edit maintenance', 'delete maintenance', 'assign maintenance',
            'view inventory', 'create inventory', 'edit inventory', 'delete inventory',
            'view tco', 'create tco', 'edit tco', 'delete tco',
            'view companies', 'create companies', 'edit companies', 'delete companies',
            'view reports', 'export reports',
            'view settings', 'edit settings',
        ])->delete();
    }
};
