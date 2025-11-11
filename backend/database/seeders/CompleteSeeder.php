<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Company;
use App\Models\Asset;
use App\Models\Category;
use App\Models\Location;
use App\Models\MaintenanceSchedule;
use App\Models\MaintenanceHistory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class CompleteSeeder extends Seeder
{
    public function run(): void
    {
        // Create main company
        $company = Company::firstOrCreate(
            ['name' => 'Patrimon Demo'],
            [
                'description' => 'Entreprise de démonstration',
                'address' => '123 rue de la Demo, Paris',
                'tax_id' => 'FR123456789',
                'is_active' => true,
            ]
        );

        // Create admin user
        $admin = User::firstOrCreate(
            ['email' => 'admin@patrimon.com'],
            [
                'name' => 'Admin Patrimon',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'status' => 'active',
            ]
        );

        // Create regular user
        $user = User::firstOrCreate(
            ['email' => 'user@patrimon.com'],
            [
                'name' => 'User Demo',
                'password' => Hash::make('password'),
                'role' => 'collaborator',
                'status' => 'active',
            ]
        );

        // Attach users to company
        $admin->companies()->syncWithoutDetaching([$company->id => ['is_primary' => true]]);
        $user->companies()->syncWithoutDetaching([$company->id => ['is_primary' => true]]);

        // Attach existing user
        $existingUser = User::where('email', '!=', 'admin@patrimon.com')
            ->where('email', '!=', 'user@patrimon.com')
            ->first();
        
        if ($existingUser && $existingUser->companies()->count() == 0) {
            $existingUser->companies()->syncWithoutDetaching([$company->id => ['is_primary' => true]]);
        }

        // Create categories
        $categories = [
            ['name' => 'Informatique', 'description' => 'Équipements informatiques'],
            ['name' => 'Mobilier', 'description' => 'Meubles de bureau'],
            ['name' => 'Véhicules', 'description' => 'Voitures et utilitaires'],
            ['name' => 'Machines', 'description' => 'Équipements industriels'],
        ];

        foreach ($categories as $cat) {
            Category::firstOrCreate(
                ['name' => $cat['name'], 'company_id' => $company->id],
                array_merge($cat, ['company_id' => $company->id])
            );
        }

        // Create locations
        $locations = [
            ['name' => 'Bureau Paris', 'address' => '123 rue de Paris, 75001 Paris'],
            ['name' => 'Entrepôt Lyon', 'address' => '456 avenue de Lyon, 69000 Lyon'],
            ['name' => 'Agence Marseille', 'address' => '789 bd de Marseille, 13000 Marseille'],
        ];

        foreach ($locations as $loc) {
            Location::firstOrCreate(
                ['name' => $loc['name'], 'company_id' => $company->id],
                array_merge($loc, ['company_id' => $company->id])
            );
        }

        // Create some assets
        $itCategory = Category::where('company_id', $company->id)->where('name', 'Informatique')->first();
        $parisLocation = Location::where('company_id', $company->id)->where('name', 'Bureau Paris')->first();

        if ($itCategory && $parisLocation) {
            for ($i = 1; $i <= 5; $i++) {
                Asset::firstOrCreate(
                    [
                        'serial_number' => "IT-2024-" . str_pad($i, 3, '0', STR_PAD_LEFT),
                        'company_id' => $company->id
                    ],
                    [
                        'name' => "Ordinateur Portable $i",
                        'category_id' => $itCategory->id,
                        'location_id' => $parisLocation->id,
                        'purchase_date' => now()->subMonths(rand(1, 24)),
                        'purchase_price' => rand(800, 2000),
                        'status' => ['available', 'in_use', 'maintenance'][rand(0, 2)],
                        'condition' => ['excellent', 'good', 'fair'][rand(0, 2)],
                        'depreciation_method' => 'linear',
                        'useful_life_years' => 3,
                    ]
                );
            }
        }

        $this->command->info('Complete seeding finished successfully!');
    }
}
