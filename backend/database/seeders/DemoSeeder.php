<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Company;
use App\Models\Category;
use App\Models\Location;
use App\Models\Asset;
use App\Models\MaintenanceSchedule;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create company
        $company = Company::create([
            'name' => 'Demo Company',
            'description' => 'Company for testing',
            'address' => '123 Main Street, City',
            'is_active' => true,
        ]);

        // Create admin user
        $admin = User::create([
            'name' => 'Admin User',
            'email' => 'admin@demo.com',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'status' => 'active',
        ]);

        $admin->companies()->attach($company->id, ['is_primary' => true]);

        // Create collaborator user
        $user = User::create([
            'name' => 'Demo User',
            'email' => 'user@demo.com',
            'password' => Hash::make('password123'),
            'role' => 'collaborator',
            'status' => 'active',
            'created_by' => $admin->id,
        ]);

        $user->companies()->attach($company->id, ['is_primary' => true]);

        // Create categories
        $categories = [
            ['name' => 'IT Equipment', 'description' => 'Computers, servers, network equipment'],
            ['name' => 'Office Furniture', 'description' => 'Desks, chairs, cabinets'],
            ['name' => 'Vehicles', 'description' => 'Company cars, trucks'],
            ['name' => 'Machinery', 'description' => 'Industrial equipment'],
        ];

        foreach ($categories as $cat) {
            Category::create(array_merge($cat, ['company_id' => $company->id]));
        }

        // Create locations
        $locations = [
            ['name' => 'Main Office', 'address' => '123 Main St', 'building' => 'Building A', 'floor' => '1'],
            ['name' => 'Warehouse', 'address' => '456 Storage Rd', 'building' => 'Building B'],
            ['name' => 'Branch Office', 'address' => '789 Branch Ave', 'floor' => '3'],
        ];

        foreach ($locations as $loc) {
            Location::create(array_merge($loc, ['company_id' => $company->id]));
        }

        // Create sample assets
        $itCategory = Category::where('name', 'IT Equipment')->first();
        $furnitureCategory = Category::where('name', 'Office Furniture')->first();
        $mainOffice = Location::where('name', 'Main Office')->first();

        $assets = [
            [
                'name' => 'Dell Laptop XPS 15',
                'serial_number' => 'DELL-001',
                'category_id' => $itCategory->id,
                'location_id' => $mainOffice->id,
                'company_id' => $company->id,
                'purchase_date' => now()->subYears(1),
                'purchase_price' => 1500,
                'status' => 'in_use',
                'condition' => 'good',
                'depreciation_method' => 'linear',
                'useful_life_years' => 3,
                'salvage_value' => 200,
            ],
            [
                'name' => 'HP Printer LaserJet',
                'serial_number' => 'HP-PRINT-001',
                'category_id' => $itCategory->id,
                'location_id' => $mainOffice->id,
                'company_id' => $company->id,
                'purchase_date' => now()->subMonths(6),
                'purchase_price' => 800,
                'status' => 'available',
                'condition' => 'excellent',
                'depreciation_method' => 'linear',
                'useful_life_years' => 5,
                'salvage_value' => 100,
            ],
            [
                'name' => 'Office Desk - Standing',
                'serial_number' => 'DESK-001',
                'category_id' => $furnitureCategory->id,
                'location_id' => $mainOffice->id,
                'company_id' => $company->id,
                'purchase_date' => now()->subMonths(3),
                'purchase_price' => 600,
                'status' => 'in_use',
                'condition' => 'excellent',
                'depreciation_method' => 'linear',
                'useful_life_years' => 10,
                'salvage_value' => 50,
            ],
        ];

        foreach ($assets as $assetData) {
            $asset = Asset::create($assetData);

            // Create maintenance schedule for IT equipment
            if ($asset->category_id === $itCategory->id) {
                MaintenanceSchedule::create([
                    'asset_id' => $asset->id,
                    'type' => 'preventive',
                    'frequency' => 'quarterly',
                    'next_due_date' => now()->addMonths(3),
                    'description' => 'Regular maintenance and cleaning',
                    'estimated_cost' => 50,
                    'assigned_to' => $user->id,
                    'status' => 'active',
                ]);
            }
        }

        $this->command->info('✅ Demo data seeded successfully!');
        $this->command->info('📧 Admin: admin@demo.com / password123');
        $this->command->info('📧 User: user@demo.com / password123');
    }
}
