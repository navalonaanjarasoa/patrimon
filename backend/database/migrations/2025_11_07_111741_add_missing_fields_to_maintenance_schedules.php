<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('maintenance_schedules', function (Blueprint $table) {
            // Add type column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'type')) {
                $table->enum('type', ['preventive', 'corrective', 'inspection'])->default('preventive')->after('asset_id');
            }
            
            // Add frequency column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'frequency')) {
                $table->string('frequency')->default('once')->after('title');
            }
            
            // Add frequency_value column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'frequency_value')) {
                $table->integer('frequency_value')->nullable()->after('frequency');
            }
            
            // Add next_due_date column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'next_due_date')) {
                $table->date('next_due_date')->nullable()->after('frequency_value');
            }
            
            // Add last_performed_date column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'last_performed_date')) {
                $table->date('last_performed_date')->nullable()->after('next_due_date');
            }
            
            // Add assigned_to column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'assigned_to')) {
                $table->string('assigned_to')->nullable()->after('estimated_cost');
            }
            
            // Add status column if it doesn't exist
            if (!Schema::hasColumn('maintenance_schedules', 'status')) {
                $table->enum('status', ['active', 'completed', 'cancelled'])->default('active')->after('assigned_to');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('maintenance_schedules', function (Blueprint $table) {
            $table->dropColumn(['type', 'frequency', 'frequency_value', 'next_due_date', 'last_performed_date', 'assigned_to', 'status']);
        });
    }
};
