<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('serial_number')->unique();
            $table->uuid('company_id')->nullable();
            $table->uuid('category_id')->nullable();
            $table->uuid('location_id')->nullable();
            $table->date('purchase_date')->nullable();
            $table->decimal('purchase_price', 12, 2)->nullable();
            $table->enum('status', ['available', 'in_use', 'maintenance', 'retired'])->default('available');
            $table->enum('condition', ['excellent', 'good', 'fair', 'poor'])->default('good');
            $table->text('notes')->nullable();
            
            // Depreciation fields
            $table->enum('depreciation_method', ['linear', 'declining_balance', 'units_of_production', 'none'])->default('none');
            $table->decimal('depreciation_rate', 5, 2)->nullable();
            $table->integer('useful_life_years')->nullable();
            $table->decimal('salvage_value', 12, 2)->nullable();
            
            // Usage tracking
            $table->integer('total_units')->nullable();
            $table->integer('units_used')->default(0);
            $table->integer('current_usage_value')->default(0);
            $table->enum('usage_unit', ['kilometers', 'hours', 'cycles', 'pages', 'units'])->nullable();
            
            // Metadata
            $table->string('image_url')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('company_id')->references('id')->on('companies')->onDelete('cascade');
            $table->foreign('category_id')->references('id')->on('categories')->onDelete('set null');
            $table->foreign('location_id')->references('id')->on('locations')->onDelete('set null');
            
            $table->index(['company_id', 'status']);
            $table->index('serial_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assets');
    }
};
