<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolesAndPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Create permissions
        $permissions = [
            // User management
            'view users',
            'create users',
            'edit users',
            'delete users',
            'manage roles',
            
            // Asset management
            'view assets',
            'create assets',
            'edit assets',
            'delete assets',
            'export assets',
            
            // Category management
            'view categories',
            'create categories',
            'edit categories',
            'delete categories',
            
            // Location management
            'view locations',
            'create locations',
            'edit locations',
            'delete locations',
            
            // Maintenance management
            'view maintenance',
            'create maintenance',
            'edit maintenance',
            'delete maintenance',
            'assign maintenance',
            
            // Inventory management
            'view inventory',
            'create inventory',
            'edit inventory',
            'delete inventory',
            
            // TCO management
            'view tco',
            'create tco',
            'edit tco',
            'delete tco',
            
            // Company management
            'view companies',
            'create companies',
            'edit companies',
            'delete companies',
            
            // Reports
            'view reports',
            'export reports',
            
            // Settings
            'view settings',
            'edit settings',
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
            // User management (limited - cannot manage super_admins)
            'view users',
            'create users',
            'edit users',
            
            // Full asset management
            'view assets',
            'create assets',
            'edit assets',
            'delete assets',
            'export assets',
            
            // Full category management
            'view categories',
            'create categories',
            'edit categories',
            'delete categories',
            
            // Full location management
            'view locations',
            'create locations',
            'edit locations',
            'delete locations',
            
            // Full maintenance management
            'view maintenance',
            'create maintenance',
            'edit maintenance',
            'delete maintenance',
            'assign maintenance',
            
            // Full inventory management
            'view inventory',
            'create inventory',
            'edit inventory',
            'delete inventory',
            
            // TCO management
            'view tco',
            'create tco',
            'edit tco',
            'delete tco',
            
            // View company
            'view companies',
            
            // Reports
            'view reports',
            'export reports',
            
            // Settings (limited)
            'view settings',
        ]);
        
        // Collaborateur - Limited access
        $collaborateur = Role::firstOrCreate(['name' => 'collaborator', 'guard_name' => 'web']);
        $collaborateur->givePermissionTo([
            // View and create own assets
            'view assets',
            'create assets',
            'edit assets',
            
            // View categories and locations
            'view categories',
            'view locations',
            
            // View and manage own maintenance
            'view maintenance',
            'create maintenance',
            'edit maintenance',
            
            // View inventory
            'view inventory',
            
            // View TCO
            'view tco',
            
            // View reports
            'view reports',
        ]);

        $this->command->info('Roles and permissions created successfully!');
    }
}
