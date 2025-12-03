<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make('Illuminate\Contracts\Console\Kernel');
$kernel->bootstrap();

use App\Models\User;
use App\Models\Company;
use App\Models\Asset;
use App\Models\TcoData;

echo "=== COMPLETE TCO ANALYSIS ===\n\n";

echo "Total Companies: " . Company::count() . "\n";
echo "Total Assets: " . Asset::count() . "\n";
echo "Total TCO Data: " . TcoData::count() . "\n";
echo "Total Users: " . User::count() . "\n\n";

echo "=== Company Breakdown ===\n\n";

$companies = Company::all();
foreach ($companies as $company) {
    echo "Company: {$company->name} (ID: {$company->id})\n";
    
    $assets = Asset::where('company_id', $company->id)->get();
    echo "  Assets: " . $assets->count() . "\n";
    
    $tcoCount = TcoData::whereIn('asset_id', $assets->pluck('id'))->count();
    echo "  TCO Data: {$tcoCount}\n";
    
    $users = $company->users;
    echo "  Users: " . $users->count() . "\n";
    
    if ($users->count() > 0) {
        echo "  User emails: " . $users->pluck('email')->implode(', ') . "\n";
    }
    
    if ($assets->count() > 0) {
        echo "  Assets:\n";
        foreach ($assets as $asset) {
            $tco = TcoData::where('asset_id', $asset->id)->first();
            echo "    - {$asset->name} (Price: {$asset->purchase_price}€)";
            if ($tco) {
                echo " - TCO: {$tco->tco_total}€";
            } else {
                echo " - NO TCO";
            }
            echo "\n";
        }
    }
    
    echo "\n";
}

echo "=== END ANALYSIS ===\n";
