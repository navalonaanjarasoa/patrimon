<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tco_data', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('asset_id');
            
            // CAPEX
            $table->decimal('capex_purchase_price', 12, 2)->default(0);
            $table->decimal('capex_installation', 12, 2)->default(0);
            $table->decimal('capex_training', 12, 2)->default(0);
            $table->decimal('capex_other', 12, 2)->default(0);
            
            // OPEX
            $table->decimal('opex_energy', 12, 2)->default(0);
            $table->decimal('opex_consumables', 12, 2)->default(0);
            $table->decimal('opex_insurance', 12, 2)->default(0);
            $table->decimal('opex_other', 12, 2)->default(0);
            
            // Maintenance
            $table->decimal('maintenance_preventive', 12, 2)->default(0);
            $table->decimal('maintenance_corrective', 12, 2)->default(0);
            $table->decimal('maintenance_parts', 12, 2)->default(0);
            
            // Personnel
            $table->decimal('personnel_operator_cost', 12, 2)->default(0);
            $table->decimal('personnel_admin_cost', 12, 2)->default(0);
            
            // Downtime
            $table->decimal('downtime_cost', 12, 2)->default(0);
            $table->integer('downtime_hours')->default(0);
            
            // End of life
            $table->decimal('disposal_cost', 12, 2)->default(0);
            $table->decimal('residual_value', 12, 2)->default(0);
            
            // Indirect
            $table->decimal('indirect_storage', 12, 2)->default(0);
            $table->decimal('indirect_depreciation', 12, 2)->default(0);
            $table->decimal('indirect_other', 12, 2)->default(0);
            
            // Meta
            $table->integer('duree_vie_prevue_annees')->default(5);
            $table->decimal('tco_total', 12, 2)->default(0);
            $table->decimal('tco_annual', 12, 2)->default(0);
            
            $table->timestamps();

            $table->foreign('asset_id')->references('id')->on('assets')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tco_data');
    }
};
