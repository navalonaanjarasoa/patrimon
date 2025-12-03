<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * 
     * This migration synchronizes the legacy 'role' column in users table
     * with the actual roles from Spatie Permission (model_has_roles table)
     */
    public function up(): void
    {
        // Synchronize existing users' role column with their Spatie roles
        $users = DB::table('users')->get();
        
        foreach ($users as $user) {
            // Get the user's first role from Spatie Permission
            $role = DB::table('model_has_roles')
                ->join('roles', 'model_has_roles.role_id', '=', 'roles.id')
                ->where('model_has_roles.model_type', 'App\\Models\\User')
                ->where('model_has_roles.model_id', $user->id)
                ->value('roles.name');
            
            // Update the role column if a role was found
            if ($role) {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['role' => $role]);
                    
                echo "✓ User {$user->email} role updated to: {$role}\n";
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reset all roles to 'collaborator' (default)
        DB::table('users')->update(['role' => 'collaborator']);
    }
};
