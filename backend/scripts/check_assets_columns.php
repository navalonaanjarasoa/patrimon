<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$columns = [];
try {
    $rows = Illuminate\Support\Facades\DB::select("SELECT column_name FROM information_schema.columns WHERE table_name = 'assets' ORDER BY ordinal_position");
    foreach ($rows as $r) {
        $columns[] = $r->column_name;
    }
    echo "COLUMNS:" . PHP_EOL . implode(",", $columns) . PHP_EOL;
    echo "HAS_MODEL:" . (in_array('model', $columns) ? 'YES' : 'NO') . PHP_EOL;
} catch (Throwable $e) {
    echo "ERROR:" . $e->getMessage() . PHP_EOL;
}
