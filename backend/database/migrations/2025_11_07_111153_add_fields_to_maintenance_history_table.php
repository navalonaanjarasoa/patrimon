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
        Schema::table('maintenance_history', function (Blueprint $table) {
            $table->date('performed_date')->nullable()->after('maintenance_date');
            $table->string('title')->nullable()->after('maintenance_type');
            $table->string('performed_by')->nullable()->after('technician');
            $table->decimal('actual_cost', 10, 2)->nullable()->after('cost');
            $table->string('status')->default('completed')->after('notes');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('maintenance_history', function (Blueprint $table) {
            $table->dropColumn(['performed_date', 'title', 'performed_by', 'actual_cost', 'status']);
        });
    }
};
