<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Asset;
use App\Models\Category;
use App\Models\Location;
use App\Models\Company;

echo "=== AJOUT CATÉGORIES ET MISE À JOUR ASSETS ===\n\n";

$company = Company::first();
if (!$company) {
    echo "✗ Aucune company trouvée\n";
    exit(1);
}

echo "Company: {$company->name}\n\n";

// Créer des catégories si elles n'existent pas
$categories = [
    ['name' => 'Informatique', 'description' => 'Équipements informatiques'],
    ['name' => 'Mobilier', 'description' => 'Meubles de bureau'],
    ['name' => 'Véhicules', 'description' => 'Véhicules de la société'],
    ['name' => 'Équipements', 'description' => 'Équipements divers'],
];

echo "Création des catégories...\n";
foreach ($categories as $catData) {
    $category = Category::firstOrCreate(
        ['name' => $catData['name'], 'company_id' => $company->id],
        ['description' => $catData['description']]
    );
    echo "  ✓ {$category->name}\n";
}

// Créer des locations
$locations = [
    ['name' => 'Bureau Principal', 'address' => 'Antananarivo'],
    ['name' => 'Entrepôt', 'address' => 'Ankorondrano'],
];

echo "\nCréation des localisations...\n";
foreach ($locations as $locData) {
    $location = Location::firstOrCreate(
        ['name' => $locData['name'], 'company_id' => $company->id],
        ['address' => $locData['address']]
    );
    echo "  ✓ {$location->name}\n";
}

// Mettre à jour l'asset existant avec catégorie et location
$asset = Asset::where('company_id', $company->id)->first();
if ($asset) {
    $catInfo = Category::where('name', 'Informatique')->where('company_id', $company->id)->first();
    $locInfo = Location::first();
    
    $asset->update([
        'category_id' => $catInfo->id,
        'location_id' => $locInfo->id,
    ]);
    
    echo "\n✓ Asset '{$asset->name}' mis à jour avec catégorie et location\n";
}

// Créer quelques assets supplémentaires pour les stats
echo "\nCréation d'assets supplémentaires...\n";

$additionalAssets = [
    ['name' => 'Ordinateur Portable HP', 'category' => 'Informatique', 'status' => 'in_use', 'price' => 1200],
    ['name' => 'Bureau Executive', 'category' => 'Mobilier', 'status' => 'available', 'price' => 800],
    ['name' => 'Voiture Toyota', 'category' => 'Véhicules', 'status' => 'in_use', 'price' => 15000],
    ['name' => 'Imprimante Laser', 'category' => 'Informatique', 'status' => 'maintenance', 'price' => 450],
];

foreach ($additionalAssets as $assetData) {
    $category = Category::where('name', $assetData['category'])->where('company_id', $company->id)->first();
    $location = Location::where('company_id', $company->id)->first();
    
    $existing = Asset::where('name', $assetData['name'])->where('company_id', $company->id)->first();
    if (!$existing) {
        Asset::create([
            'company_id' => $company->id,
            'name' => $assetData['name'],
            'serial_number' => 'SN-' . strtoupper(substr(md5($assetData['name']), 0, 8)),
            'category_id' => $category->id,
            'location_id' => $location->id,
            'status' => $assetData['status'],
            'purchase_price' => $assetData['price'],
            'purchase_date' => now()->subMonths(rand(1, 12)),
            'condition' => 'good',
            'depreciation_method' => 'linear',
            'useful_life_years' => 5,
        ]);
        echo "  ✓ {$assetData['name']} créé\n";
    }
}

echo "\n=== RÉSUMÉ ===\n";
echo "Total Assets: " . Asset::where('company_id', $company->id)->count() . "\n";
echo "Total Catégories: " . Category::where('company_id', $company->id)->count() . "\n";
echo "Total Locations: " . Location::where('company_id', $company->id)->count() . "\n";

echo "\n✅ Terminé! Rechargez le dashboard pour voir les statistiques.\n";
