<?php

require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$companyId = 'a07eb47c-3256-419e-8a38-852de204aeb7';
$assets = App\Models\Asset::where('company_id', $companyId)->with('category', 'tcoData')->get();

echo "Found " . $assets->count() . " assets for company $companyId\n";

foreach($assets as $asset) {
    echo "Asset: " . $asset->name . " (ID: " . $asset->id . ")\n";
    echo "  Category: " . ($asset->category ? $asset->category->name : 'None') . "\n";
    echo "  Has TCO Data: " . ($asset->tcoData ? 'Yes' : 'No') . "\n";
    if ($asset->tcoData) {
        echo "  TCO Total: " . $asset->tcoData->tco_total . "\n";
    }
    echo "-------------------\n";
}
