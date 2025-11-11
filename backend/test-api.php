<?php

/**
 * Script de test API standalone
 * Usage: php test-api.php
 */

function callApi($method, $url, $token = null, $data = null) {
    $ch = curl_init("http://127.0.0.1:8000/api" . $url);
    
    $headers = [
        'Accept: application/json',
        'Content-Type: application/json',
    ];
    
    if ($token) {
        $headers[] = "Authorization: Bearer $token";
    }
    
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    
    if ($data) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    return [
        'code' => $httpCode,
        'body' => json_decode($response, true)
    ];
}

echo "=== Test API Patrimon ===\n\n";

// 1. Login
echo "1. Login...\n";
$loginResponse = callApi('POST', '/auth/login', null, [
    'email' => 'admin@patrimon.com',
    'password' => 'password'
]);

if ($loginResponse['code'] !== 200) {
    echo "❌ Login failed: " . json_encode($loginResponse['body']) . "\n";
    exit(1);
}

$token = $loginResponse['body']['token'] ?? null;
$user = $loginResponse['body']['user'] ?? null;

if (!$token) {
    echo "❌ No token received\n";
    exit(1);
}

echo "✅ Login successful\n";
echo "   User: {$user['name']} ({$user['email']})\n";
echo "   Token: " . substr($token, 0, 20) . "...\n\n";

// 2. Get companies
echo "2. Getting companies...\n";
$companiesResponse = callApi('GET', '/companies', $token);

if ($companiesResponse['code'] !== 200) {
    echo "❌ Failed: " . json_encode($companiesResponse['body']) . "\n";
    exit(1);
}

$companies = $companiesResponse['body'];
echo "✅ Found " . count($companies) . " companies\n";
foreach ($companies as $company) {
    echo "   - {$company['name']} (ID: {$company['id']})\n";
}
echo "\n";

// 3. Get categories
echo "3. Getting categories...\n";
$categoriesResponse = callApi('GET', '/categories', $token);

if ($categoriesResponse['code'] !== 200) {
    echo "❌ Failed: " . json_encode($categoriesResponse['body']) . "\n";
    exit(1);
}

$categories = $categoriesResponse['body'];
echo "✅ Found " . count($categories) . " categories\n";
foreach ($categories as $cat) {
    echo "   - {$cat['name']}\n";
}
echo "\n";

// 4. Get locations
echo "4. Getting locations...\n";
$locationsResponse = callApi('GET', '/locations', $token);

if ($locationsResponse['code'] !== 200) {
    echo "❌ Failed: " . json_encode($locationsResponse['body']) . "\n";
    exit(1);
}

$locations = $locationsResponse['body'];
echo "✅ Found " . count($locations) . " locations\n";
foreach ($locations as $loc) {
    echo "   - {$loc['name']}\n";
}
echo "\n";

// 5. Get assets (THE MAIN TEST)
echo "5. Getting assets...\n";
$assetsResponse = callApi('GET', '/assets', $token);

if ($assetsResponse['code'] !== 200) {
    echo "❌ Failed with code {$assetsResponse['code']}\n";
    echo "   Response: " . json_encode($assetsResponse['body'], JSON_PRETTY_PRINT) . "\n";
    exit(1);
}

$assets = $assetsResponse['body'];

// Check if paginated or direct array
if (isset($assets['data'])) {
    $assetsList = $assets['data'];
    echo "✅ Found {$assets['total']} assets (paginated)\n";
} else {
    $assetsList = $assets;
    echo "✅ Found " . count($assetsList) . " assets (direct array)\n";
}

if (empty($assetsList)) {
    echo "⚠️  WARNING: Asset list is empty!\n";
} else {
    foreach ($assetsList as $asset) {
        echo "   - {$asset['name']} ({$asset['serial_number']}) - {$asset['status']}\n";
    }
}
echo "\n";

// 6. Test creating an asset
echo "6. Creating a new asset...\n";
$createResponse = callApi('POST', '/assets', $token, [
    'name' => 'Test Asset from API',
    'category_id' => $categories[0]['id'] ?? null,
    'location_id' => $locations[0]['id'] ?? null,
    'serial_number' => 'TEST-' . time(),
    'purchase_date' => date('Y-m-d'),
    'purchase_price' => 1500,
    'status' => 'available',
    'condition' => 'excellent',
]);

if ($createResponse['code'] !== 201 && $createResponse['code'] !== 200) {
    echo "❌ Failed with code {$createResponse['code']}\n";
    echo "   Response: " . json_encode($createResponse['body'], JSON_PRETTY_PRINT) . "\n";
} else {
    $newAsset = $createResponse['body'];
    echo "✅ Asset created successfully\n";
    echo "   ID: {$newAsset['id']}\n";
    echo "   Name: {$newAsset['name']}\n\n";
    
    // 7. Verify it appears in the list
    echo "7. Verifying new asset appears in list...\n";
    $verifyResponse = callApi('GET', '/assets', $token);
    
    if ($verifyResponse['code'] === 200) {
        $verifyAssets = $verifyResponse['body'];
        $verifyList = isset($verifyAssets['data']) ? $verifyAssets['data'] : $verifyAssets;
        
        $found = false;
        foreach ($verifyList as $asset) {
            if ($asset['id'] === $newAsset['id']) {
                $found = true;
                break;
            }
        }
        
        if ($found) {
            echo "✅ New asset found in list!\n";
        } else {
            echo "❌ New asset NOT found in list (but was created)\n";
        }
    }
}

echo "\n=== Test completed ===\n";
