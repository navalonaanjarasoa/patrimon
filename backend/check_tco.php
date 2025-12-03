<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\TcoData;
use App\Models\Asset;
use App\Models\User;
use App\Models\Company;

echo "=== TCO DEBUG INFO ===\n\n";

echo "TCO Data count: " . TcoData::count() . "\n";
echo "Assets count: " . Asset::count() . "\n";
echo "Users count: " . User::count() . "\n";
echo "Companies count: " . Company::count() . "\n\n";

// Check first user
$user = User::first();
if ($user) {
    echo "First user: " . $user->email . "\n";
    echo "User companies: " . $user->companies()->count() . "\n";
    
    if ($user->companies()->count() > 0) {
        $company = $user->companies()->first();
        echo "Company ID: " . $company->id . "\n";
        echo "Company name: " . $company->name . "\n";
        
        $assets = Asset::where('company_id', $company->id)->take(5)->get();
        echo "\nFirst 5 assets for this company:\n";
        foreach ($assets as $asset) {
            echo "  - {$asset->name} (ID: {$asset->id}, Price: {$asset->purchase_price})\n";
            
            $tco = TcoData::where('asset_id', $asset->id)->first();
            if ($tco) {
                echo "    TCO exists: Total={$tco->tco_total}, Annual={$tco->tco_annual}\n";
            } else {
                echo "    No TCO data\n";
            }
        }
    }
}

echo "\n=== END DEBUG ===\n";
