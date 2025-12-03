<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make('Illuminate\Contracts\Console\Kernel');
$kernel->bootstrap();

use App\Models\User;

echo "=== TCO INDEX API TEST ===\n\n";

$user = User::whereHas('companies')->first();

if (!$user) {
    echo "No user with company found!\n";
    exit(1);
}

echo "Testing with user: {$user->email}\n";
echo "Company: " . $user->companies->first()->name . "\n\n";

$request = \Illuminate\Http\Request::create('/api/tco', 'GET');
$request->setUserResolver(function() use ($user) {
    return $user;
});

try {
    $controller = new \App\Http\Controllers\Api\TcoController();
    $response = $controller->index($request);
    
    echo "API Response Status: " . $response->getStatusCode() . "\n";
    echo "API Response Content:\n";
    $data = json_decode($response->getContent(), true);
    echo "Number of TCO records: " . count($data) . "\n";
    
    if (count($data) > 0) {
        echo "\nFirst TCO record:\n";
        echo json_encode($data[0], JSON_PRETTY_PRINT) . "\n";
    }
    
} catch (\Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo $e->getTraceAsString() . "\n";
}

echo "\n=== TEST COMPLETE ===\n";
