<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventory_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('campaign_id');
            $table->uuid('asset_id');
            $table->uuid('expected_location_id')->nullable();
            $table->uuid('actual_location_id')->nullable();
            $table->string('expected_condition')->nullable();
            $table->string('actual_condition')->nullable();
            $table->boolean('is_found')->default(false);
            $table->text('notes')->nullable();
            $table->string('verified_by')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();

            $table->foreign('campaign_id')->references('id')->on('inventory_campaigns')->onDelete('cascade');
            $table->foreign('asset_id')->references('id')->on('assets')->onDelete('cascade');
            $table->foreign('expected_location_id')->references('id')->on('locations')->onDelete('set null');
            $table->foreign('actual_location_id')->references('id')->on('locations')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_items');
    }
};
