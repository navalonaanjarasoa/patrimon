<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class SystemAdminRoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * 
     * This seeder creates the system_admin role which has global access
     * to all resources across all companies in the system.
     * 
     * Role hierarchy:
     * - system_admin: Global administrator (can see/manage all companies, users, assets)
     * - super_admin: Company-scoped administrator (can only see/manage their own company)
     * - admin: Company manager (limited permissions within their company)
     * - collaborator: Basic user (read/use permissions within their company)
     */
    public function run(): void
    {
        // Create system_admin role if it doesn't exist
        $systemAdminRole = Role::firstOrCreate(['name' => 'system_admin']);

        // Get all existing permissions
        $permissions = Permission::all();

        // Assign all permissions to system_admin
        $systemAdminRole->syncPermissions($permissions);

        $this->command->info('✓ system_admin role created/updated with all permissions');
        $this->command->info('✓ This role has global access to all companies and resources');
        $this->command->warn('⚠ super_admin role is now company-scoped and cannot see other companies');
    }
}
