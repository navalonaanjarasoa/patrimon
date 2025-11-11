<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Company;
use App\Models\Asset;

echo "=== DIAGNOSTIC COMPLET ===\n\n";

$user = User::where('email', 'test@patrimon.com')->first();
if (!$user) {
    echo "✗ Utilisateur test@patrimon.com non trouvé\n";
    exit(1);
}

echo "✓ Utilisateur: {$user->name}\n";
echo "  Email: {$user->email}\n";

$companies = $user->companies;
echo "\n✓ Companies attachées: {$companies->count()}\n";

foreach ($companies as $company) {
    echo "\n  Company: {$company->name} (ID: {$company->id})\n";
    
    // Assets de cette company
    $assets = Asset::where('company_id', $company->id)->get();
    echo "  Assets: {$assets->count()}\n";
    
    if ($assets->count() > 0) {
        foreach ($assets as $asset) {
            echo "    - {$asset->name} ({$asset->status})\n";
        }
    } else {
        echo "    ⚠ AUCUN ASSET pour cette company!\n";
        echo "    Création d'un asset de test...\n";
        
        $testAsset = Asset::create([
            'company_id' => $company->id,
            'name' => 'Ordinateur Dell',
            'serial_number' => 'DELL-' . rand(1000, 9999),
            'purchase_date' => now()->subMonths(6),
            'purchase_price' => 1200.00,
            'status' => 'available',
            'condition' => 'good',
            'depreciation_method' => 'linear',
            'useful_life_years' => 5,
        ]);
        
        echo "    ✓ Asset créé: {$testAsset->name}\n";
    }
}

// Vérifier tous les assets
echo "\n=== TOUS LES ASSETS ===\n";
$allAssets = Asset::with(['company', 'category', 'location'])->get();
echo "Total: {$allAssets->count()}\n\n";

foreach ($allAssets as $asset) {
    echo "  - {$asset->name}\n";
    echo "    Company: " . ($asset->company->name ?? 'N/A') . "\n";
    echo "    Category: " . ($asset->category->name ?? 'N/A') . "\n";
    echo "    Location: " . ($asset->location->name ?? 'N/A') . "\n";
    echo "    Status: {$asset->status}\n\n";
}

echo "\n=== TEST API ===\n";
echo "Pour tester l'API, connectez-vous avec:\n";
echo "  Email: test@patrimon.com\n";
echo "  Password: password123\n";
