<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "=== DIAGNOSTIC DES ACTIFS ===\n\n";

// Vérifier la connexion DB
try {
    DB::connection()->getPdo();
    echo "✓ Connexion base de données OK\n";
} catch (\Exception $e) {
    echo "✗ Erreur connexion DB: " . $e->getMessage() . "\n";
    exit(1);
}

// Compter les entreprises
$companiesCount = App\Models\Company::count();
echo "✓ Entreprises: $companiesCount\n";

if ($companiesCount > 0) {
    $company = App\Models\Company::first();
    echo "  - Première entreprise: {$company->name} (ID: {$company->id})\n";
}

// Compter les assets
$assetsCount = App\Models\Asset::count();
echo "✓ Actifs total: $assetsCount\n";

if ($assetsCount > 0) {
    echo "\n=== LISTE DES ACTIFS ===\n";
    foreach (App\Models\Asset::with(['category', 'location'])->get() as $asset) {
        echo "  - {$asset->name}\n";
        echo "    ID: {$asset->id}\n";
        echo "    Company ID: {$asset->company_id}\n";
        echo "    Catégorie: " . ($asset->category->name ?? 'N/A') . "\n";
        echo "    Location: " . ($asset->location->name ?? 'N/A') . "\n";
        echo "    Statut: {$asset->status}\n";
        echo "\n";
    }
} else {
    echo "  Aucun actif trouvé. Exécutez: php artisan db:seed\n";
}

// Vérifier les users
$usersCount = App\Models\User::count();
echo "✓ Utilisateurs: $usersCount\n";

if ($usersCount > 0) {
    $user = App\Models\User::first();
    echo "  - Premier user: {$user->name} ({$user->email})\n";
    
    // Vérifier les companies de l'user
    $userCompanies = $user->companies()->count();
    echo "  - Companies de cet user: $userCompanies\n";
    
    if ($userCompanies > 0) {
        foreach ($user->companies as $company) {
            echo "    * {$company->name}\n";
        }
    }
}

echo "\n=== FIN DU DIAGNOSTIC ===\n";
