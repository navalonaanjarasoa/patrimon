<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('tco_data')) {
            Schema::create('tco_data', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('asset_id')->constrained('assets')->onDelete('cascade');
                $table->decimal('acquisition_cost', 15, 2)->default(0);
                $table->decimal('maintenance_cost', 15, 2)->default(0);
                $table->decimal('operational_cost', 15, 2)->default(0);
                $table->decimal('disposal_cost', 15, 2)->default(0);
                $table->decimal('total_cost', 15, 2)->default(0);
                $table->date('calculation_date');
                $table->integer('ownership_months')->default(0);
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('tco_data');
    }
};
