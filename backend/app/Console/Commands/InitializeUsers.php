<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\Company;
use Illuminate\Console\Command;

class InitializeUsers extends Command
{
    protected $signature = 'users:initialize';
    protected $description = 'Attach all users to companies';

    public function handle()
    {
        $users = User::all();
        $companies = Company::all();
        
        if ($companies->isEmpty()) {
            $this->error('No companies found. Please create companies first.');
            return 1;
        }

        $defaultCompany = $companies->first();

        foreach ($users as $user) {
            if ($user->companies()->count() == 0) {
                $user->companies()->attach($defaultCompany->id, ['is_primary' => true]);
                $this->info("Attached user {$user->email} to company {$defaultCompany->name}");
            } else {
                $this->info("User {$user->email} already has companies");
            }
        }

        $this->info('All users initialized successfully!');
        return 0;
    }
}
