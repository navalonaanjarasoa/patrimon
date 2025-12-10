<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Pour PostgreSQL, nous devons supprimer la contrainte existante et la recréer
        DB::statement("ALTER TABLE maintenance_history DROP CONSTRAINT IF EXISTS maintenance_history_maintenance_type_check");
        
        // Ajouter la nouvelle contrainte CHECK avec 'inspection' inclus
        DB::statement("ALTER TABLE maintenance_history ADD CONSTRAINT maintenance_history_maintenance_type_check CHECK (maintenance_type IN ('preventive', 'corrective', 'predictive', 'emergency', 'inspection'))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Retirer 'inspection' de la contrainte
        DB::statement("ALTER TABLE maintenance_history DROP CONSTRAINT IF EXISTS maintenance_history_maintenance_type_check");
        
        // Supprimer les enregistrements avec 'inspection' si nécessaire
        DB::statement("DELETE FROM maintenance_history WHERE maintenance_type = 'inspection'");
        
        // Recréer la contrainte sans 'inspection'
        DB::statement("ALTER TABLE maintenance_history ADD CONSTRAINT maintenance_history_maintenance_type_check CHECK (maintenance_type IN ('preventive', 'corrective', 'predictive', 'emergency'))");
    }
};
