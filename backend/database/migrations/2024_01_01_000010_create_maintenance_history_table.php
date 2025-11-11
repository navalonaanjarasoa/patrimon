<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenance_history', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('asset_id');
            $table->uuid('schedule_id')->nullable();
            $table->date('maintenance_date');
            $table->enum('maintenance_type', ['preventive', 'corrective', 'predictive', 'emergency'])->default('preventive');
            $table->text('description');
            $table->string('technician')->nullable();
            $table->decimal('cost', 10, 2)->nullable();
            $table->integer('usage_value')->nullable();
            $table->integer('downtime_hours')->nullable();
            $table->text('notes')->nullable();
            $table->uuid('created_by')->nullable();
            $table->timestamps();

            $table->foreign('asset_id')->references('id')->on('assets')->onDelete('cascade');
            $table->foreign('schedule_id')->references('id')->on('maintenance_schedules')->onDelete('set null');
            $table->foreign('created_by')->references('id')->on('users')->onDelete('set null');
            $table->index(['asset_id', 'maintenance_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_history');
    }
};
