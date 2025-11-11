<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenance_schedules', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('asset_id');
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('interval_type', ['time_based', 'usage_based', 'calendar_based'])->default('time_based');
            $table->integer('interval_value')->nullable();
            $table->enum('interval_unit', ['days', 'weeks', 'months', 'years', 'kilometers', 'hours', 'cycles'])->nullable();
            $table->date('last_maintenance_date')->nullable();
            $table->integer('last_maintenance_value')->nullable();
            $table->decimal('estimated_cost', 10, 2)->nullable();
            $table->boolean('is_critical')->default(false);
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('asset_id')->references('id')->on('assets')->onDelete('cascade');
            $table->index(['asset_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_schedules');
    }
};
