<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make('Illuminate\Contracts\Console\Kernel');
$kernel->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Route;

echo "=== TCO API TEST ===\n\n";

// Get first user with a company
$user = User::whereHas('companies')->first();

if (!$user) {
    echo "No user with company found!\n";
    exit(1);
}

echo "Testing with user: {$user->email}\n";
echo "Company: " . $user->companies->first()->name . "\n\n";

// Simulate API request
$request = \Illuminate\Http\Request::create('/api/tco/summary', 'GET');
$request->setUserResolver(function() use ($user) {
    return $user;
});

try {
    $controller = new \App\Http\Controllers\Api\TcoController();
    $response = $controller->summary($request);
    
    echo "API Response Status: " . $response->getStatusCode() . "\n";
    echo "API Response Content:\n";
    echo json_encode(json_decode($response->getContent()), JSON_PRETTY_PRINT) . "\n";
    
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString() . "\n";
}

echo "\n=== TEST COMPLETE ===\n";
