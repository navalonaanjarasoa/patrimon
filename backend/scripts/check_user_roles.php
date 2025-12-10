<?php

require __DIR__ . '/../vendor/autoload.php';

$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\User;
use Spatie\Permission\Models\Role;

echo "=== CHECKING USER ROLES ===\n\n";

// Find the user
$user = User::where('email', 'navalona anjarasoa@gmail.com')
    ->orWhere('email', 'navalonaanjarasoa@gmail.com')
    ->first();

if (!$user) {
    echo "❌ User not found. Let's check all users:\n\n";
    $users = User::all();
    foreach ($users as $u) {
        echo "User: {$u->name} ({$u->email})\n";
        echo "  ID: {$u->id}\n";
        echo "  Roles: " . $u->roles->pluck('name')->implode(', ') . "\n";
        echo "  Companies: " . $u->companies->pluck('name')->implode(', ') . "\n\n";
    }
    exit;
}

echo "✅ User found: {$user->name} ({$user->email})\n";
echo "User ID: {$user->id}\n";
echo "Current roles: " . ($user->roles->count() > 0 ? $user->roles->pluck('name')->implode(', ') : 'NONE') . "\n";
echo "Companies: " . $user->companies->pluck('name')->implode(', ') . "\n\n";

// Check available roles
echo "=== AVAILABLE ROLES ===\n";
$roles = Role::all();
foreach ($roles as $role) {
    echo "- {$role->name}\n";
}

echo "\n=== FIXING USER ROLE ===\n";

// Check if user has any role
if ($user->roles->count() === 0) {
    echo "⚠️  User has NO roles assigned!\n";
    echo "Assigning 'super_admin' role...\n";
    
    // Make sure the role exists
    $superAdminRole = Role::firstOrCreate(['name' => 'super_admin']);
    
    // Assign the role
    $user->assignRole('super_admin');
    
    // Also update the role column in users table for backward compatibility
    $user->update(['role' => 'super_admin']);
    
    // Reload user
    $user = $user->fresh();
    
    echo "✅ Role assigned!\n";
    echo "New roles: " . $user->roles->pluck('name')->implode(', ') . "\n";
    echo "Role column: " . $user->role . "\n";
} else {
    echo "✅ User already has roles: " . $user->roles->pluck('name')->implode(', ') . "\n";
}

echo "\n=== VERIFICATION ===\n";
echo "hasRole('super_admin'): " . ($user->hasRole('super_admin') ? 'YES' : 'NO') . "\n";
echo "hasRole('admin'): " . ($user->hasRole('admin') ? 'YES' : 'NO') . "\n";
echo "hasAnyRole(['super_admin', 'admin']): " . ($user->hasAnyRole(['super_admin', 'admin']) ? 'YES' : 'NO') . "\n";
