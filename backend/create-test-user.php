<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Company;
use Illuminate\Support\Facades\Hash;

echo "=== CRÉATION UTILISATEUR TEST ===\n\n";

// Vérifier si l'user existe déjà
$existingUser = User::where('email', 'test@patrimon.com')->first();
if ($existingUser) {
    echo "✓ Utilisateur test@patrimon.com existe déjà\n";
    echo "  Password: password123\n";
    
    // Vérifier ses companies
    $companies = $existingUser->companies;
    if ($companies->count() > 0) {
        echo "  Entreprises: {$companies->count()}\n";
        foreach ($companies as $company) {
            echo "    - {$company->name}\n";
        }
    } else {
        echo "  ⚠ Aucune entreprise associée - ajout...\n";
        $company = Company::first();
        if ($company) {
            $existingUser->companies()->attach($company->id);
            echo "  ✓ Attaché à: {$company->name}\n";
        }
    }
    exit(0);
}

// Créer nouvel utilisateur
$user = User::create([
    'name' => 'Test User',
    'email' => 'test@patrimon.com',
    'password' => Hash::make('password123'),
    'email_verified_at' => now(),
]);

echo "✓ Utilisateur créé: {$user->name}\n";
echo "  Email: {$user->email}\n";
echo "  Password: password123\n";

// Attacher à la première company
$company = Company::first();
if ($company) {
    $user->companies()->attach($company->id);
    echo "✓ Attaché à l'entreprise: {$company->name}\n";
    
    // Vérifier les assets de cette company
    $assetsCount = App\Models\Asset::where('company_id', $company->id)->count();
    echo "  Assets de cette company: $assetsCount\n";
} else {
    echo "⚠ Aucune entreprise trouvée - créer une company d'abord\n";
}

echo "\n=== INSTRUCTIONS ===\n";
echo "Connectez-vous avec:\n";
echo "  Email: test@patrimon.com\n";
echo "  Password: password123\n";
