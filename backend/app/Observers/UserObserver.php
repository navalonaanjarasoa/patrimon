<?php

namespace App\Observers;

use App\Models\User;

class UserObserver
{
    /**
     * Handle the User "created" event.
     * After a user is created, sync the role column with Spatie roles
     */
    public function created(User $user): void
    {
        $this->syncRoleColumn($user);
    }

    /**
     * Handle the User "updated" event.
     * After a user is updated, sync the role column with Spatie roles
     */
    public function updated(User $user): void
    {
        // Only sync if the update wasn't for the role column itself (avoid infinite loop)
        if (!$user->wasChanged('role')) {
            $this->syncRoleColumn($user);
        }
    }

    /**
     * Sync the legacy 'role' column with the user's Spatie Permission role
     */
    private function syncRoleColumn(User $user): void
    {
        // Get the first role from Spatie Permission
        $spatieRole = $user->roles()->first();
        
        if ($spatieRole && $user->role !== $spatieRole->name) {
            // Update without triggering events to avoid infinite loop
            $user->withoutEvents(function () use ($user, $spatieRole) {
                $user->forceFill(['role' => $spatieRole->name])->save();
            });
        }
    }
}
