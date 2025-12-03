<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make('Illuminate\Contracts\Console\Kernel');
$kernel->bootstrap();

use App\Models\User;
use App\Models\Asset;
use App\Models\TcoData;
use App\Models\Company;

echo "\n";
echo "╔══════════════════════════════════════════════════════════════════╗\n";
echo "║            TCO (Total Cost of Ownership) - STATUS                ║\n";
echo "╚══════════════════════════════════════════════════════════════════╝\n";
echo "\n";

// Check data counts
$tcoCount = TcoData::count();
$assetCount = Asset::count();
$companyCount = Company::count();
$userCount = User::count();

echo "📊 DATABASE STATS\n";
echo "─────────────────────────────────────────────────────────────────\n";
echo "  Companies: {$companyCount}\n";
echo "  Users: {$userCount}\n";
echo "  Assets: {$assetCount}\n";
echo "  TCO Data: {$tcoCount}\n";
echo "\n";

// Check if all assets have TCO
$assetsWithoutTco = Asset::doesntHave('tcoData')->count();

if ($assetsWithoutTco > 0) {
    echo "⚠️  WARNING: {$assetsWithoutTco} assets don't have TCO data\n";
    echo "   Run: php artisan tco:generate\n";
    echo "\n";
} else {
    echo "✅ All assets have TCO data!\n\n";
}

// Test API endpoints
echo "🔧 API TESTS\n";
echo "─────────────────────────────────────────────────────────────────\n";

$user = User::whereHas('companies')->first();

if (!$user) {
    echo "❌ No user with company found\n";
    exit(1);
}

echo "  Testing with: {$user->email}\n";
$company = $user->companies->first();
echo "  Company: {$company->name}\n\n";

// Test summary endpoint
try {
    $request = \Illuminate\Http\Request::create('/api/tco/summary', 'GET');
    $request->setUserResolver(function() use ($user) {
        return $user;
    });
    
    $controller = new \App\Http\Controllers\Api\TcoController();
    $response = $controller->summary($request);
    
    if ($response->getStatusCode() === 200) {
        echo "  ✅ GET /api/tco/summary - OK\n";
        
        $data = json_decode($response->getContent(), true);
        $summary = $data['summary'];
        
        echo "     Total Assets: " . $summary['total_assets'] . "\n";
        echo "     Total TCO: " . number_format($summary['total_tco'], 2) . "€\n";
        echo "     Average TCO: " . number_format($summary['average_tco'], 2) . "€\n";
    } else {
        echo "  ❌ GET /api/tco/summary - Failed\n";
    }
} catch (\Exception $e) {
    echo "  ❌ GET /api/tco/summary - Error: " . $e->getMessage() . "\n";
}

echo "\n";

// Test index endpoint
try {
    $request = \Illuminate\Http\Request::create('/api/tco', 'GET');
    $request->setUserResolver(function() use ($user) {
        return $user;
    });
    
    $controller = new \App\Http\Controllers\Api\TcoController();
    $response = $controller->index($request);
    
    if ($response->getStatusCode() === 200) {
        $data = json_decode($response->getContent(), true);
        echo "  ✅ GET /api/tco - OK\n";
        echo "     Records returned: " . count($data) . "\n";
    } else {
        echo "  ❌ GET /api/tco - Failed\n";
    }
} catch (\Exception $e) {
    echo "  ❌ GET /api/tco - Error: " . $e->getMessage() . "\n";
}

echo "\n";

// Summary by company
echo "📈 TCO BY COMPANY\n";
echo "─────────────────────────────────────────────────────────────────\n";

$companies = Company::all();
foreach ($companies as $comp) {
    $assets = Asset::where('company_id', $comp->id)->get();
    $tcoTotal = TcoData::whereIn('asset_id', $assets->pluck('id'))->sum('tco_total');
    
    echo "  {$comp->name}:\n";
    echo "    Assets: " . $assets->count() . "\n";
    echo "    Total TCO: " . number_format($tcoTotal, 2) . "€\n";
}

echo "\n";
echo "╔══════════════════════════════════════════════════════════════════╗\n";
echo "║                         SYSTEM STATUS: ";

if ($assetsWithoutTco === 0 && $tcoCount > 0) {
    echo "✅ OK                   ║\n";
} else {
    echo "⚠️  NEEDS ATTENTION     ║\n";
}

echo "╚══════════════════════════════════════════════════════════════════╝\n";
echo "\n";

if ($assetsWithoutTco === 0 && $tcoCount > 0) {
    echo "🎉 TCO system is fully operational!\n";
    echo "\n";
    echo "Next steps:\n";
    echo "  1. Start backend: php artisan serve\n";
    echo "  2. Start frontend: cd ../frontend && npm run dev\n";
    echo "  3. Login and navigate to TCO page\n";
} else {
    echo "⚠️  Action required:\n";
    echo "  Run: php artisan tco:generate\n";
}

echo "\n";
