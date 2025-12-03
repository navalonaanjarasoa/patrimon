<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');

        // Fix model_has_permissions table to use UUID for model_morph_key
        Schema::table($tableNames['model_has_permissions'], function (Blueprint $table) use ($columnNames) {
            // Drop primary key first
            $table->dropPrimary(['permission_id', $columnNames['model_morph_key'], 'model_type']);
        });
        
        // Use raw SQL for PostgreSQL type conversion
        DB::statement("ALTER TABLE model_has_permissions ALTER COLUMN model_id TYPE uuid USING model_id::text::uuid");
        
        Schema::table($tableNames['model_has_permissions'], function (Blueprint $table) use ($columnNames) {
            // Recreate primary key
            $table->primary(['permission_id', $columnNames['model_morph_key'], 'model_type'],
                'model_has_permissions_permission_model_type_primary');
        });

        // Fix model_has_roles table to use UUID for model_morph_key
        Schema::table($tableNames['model_has_roles'], function (Blueprint $table) use ($columnNames) {
            // Drop primary key first
            $table->dropPrimary(['role_id', $columnNames['model_morph_key'], 'model_type']);
        });
        
        // Use raw SQL for PostgreSQL type conversion
        DB::statement("ALTER TABLE model_has_roles ALTER COLUMN model_id TYPE uuid USING model_id::text::uuid");
        
        Schema::table($tableNames['model_has_roles'], function (Blueprint $table) use ($columnNames) {
            // Recreate primary key
            $table->primary(['role_id', $columnNames['model_morph_key'], 'model_type'],
                'model_has_roles_role_model_type_primary');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');

        // Revert model_has_permissions
        Schema::table($tableNames['model_has_permissions'], function (Blueprint $table) use ($columnNames) {
            $table->dropPrimary(['permission_id', $columnNames['model_morph_key'], 'model_type']);
            $table->unsignedBigInteger($columnNames['model_morph_key'])->change();
            $table->primary(['permission_id', $columnNames['model_morph_key'], 'model_type'],
                'model_has_permissions_permission_model_type_primary');
        });

        // Revert model_has_roles
        Schema::table($tableNames['model_has_roles'], function (Blueprint $table) use ($columnNames) {
            $table->dropPrimary(['role_id', $columnNames['model_morph_key'], 'model_type']);
            $table->unsignedBigInteger($columnNames['model_morph_key'])->change();
            $table->primary(['role_id', $columnNames['model_morph_key'], 'model_type'],
                'model_has_roles_role_model_type_primary');
        });
    }
};
