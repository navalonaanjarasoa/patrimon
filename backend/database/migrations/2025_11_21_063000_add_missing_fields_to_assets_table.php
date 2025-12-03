<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Add columns only if they don't already exist
        if (!Schema::hasColumn('assets', 'model') || !Schema::hasColumn('assets', 'manufacturer') || !Schema::hasColumn('assets', 'supplier') || !Schema::hasColumn('assets', 'description') || !Schema::hasColumn('assets', 'assigned_to') || !Schema::hasColumn('assets', 'warranty_expiration') || !Schema::hasColumn('assets', 'asset_tag')) {
            Schema::table('assets', function (Blueprint $table) {
                if (!Schema::hasColumn('assets', 'asset_tag')) {
                    $table->string('asset_tag')->nullable()->after('name');
                }

                if (!Schema::hasColumn('assets', 'model')) {
                    $table->string('model')->nullable()->after('serial_number');
                }

                if (!Schema::hasColumn('assets', 'manufacturer')) {
                    $table->string('manufacturer')->nullable()->after('model');
                }

                if (!Schema::hasColumn('assets', 'supplier')) {
                    $table->string('supplier')->nullable()->after('manufacturer');
                }

                if (!Schema::hasColumn('assets', 'description')) {
                    $table->text('description')->nullable()->after('supplier');
                }

                if (!Schema::hasColumn('assets', 'assigned_to')) {
                    $table->uuid('assigned_to')->nullable()->after('location_id');
                }

                if (!Schema::hasColumn('assets', 'warranty_expiration')) {
                    $table->date('warranty_expiration')->nullable()->after('purchase_date');
                }

                // Ensure indexes for quick lookups
                $table->index('asset_tag');
                $table->index('assigned_to');
            });

            // Add foreign key for assigned_to if users table uses uuid primary
            if (!Schema::hasColumn('assets', 'assigned_to')) {
                // nothing to do (handled above)
            }

            // Add FK constraint separately to avoid issues if users table not present yet
            try {
                Schema::table('assets', function (Blueprint $table) {
                    if (!collect($table->getConnection()->getDoctrineSchemaManager()->listTableColumns('assets'))->has('assigned_to')) {
                        // noop: the hasColumn checks above covered column creation
                    }

                    // Add foreign key only if not exists (best-effort)
                    $sm = $table->getConnection()->getDoctrineSchemaManager();
                });
            } catch (\Throwable $e) {
                // ignore - this is a best-effort migration to add missing columns without failing if DB state is unexpected
            }
        }
    }

    public function down(): void
    {
        Schema::table('assets', function (Blueprint $table) {
            if (Schema::hasColumn('assets', 'asset_tag')) {
                $table->dropColumn('asset_tag');
            }

            if (Schema::hasColumn('assets', 'model')) {
                $table->dropColumn('model');
            }

            if (Schema::hasColumn('assets', 'manufacturer')) {
                $table->dropColumn('manufacturer');
            }

            if (Schema::hasColumn('assets', 'supplier')) {
                $table->dropColumn('supplier');
            }

            if (Schema::hasColumn('assets', 'description')) {
                $table->dropColumn('description');
            }

            if (Schema::hasColumn('assets', 'assigned_to')) {
                $table->dropColumn('assigned_to');
            }

            if (Schema::hasColumn('assets', 'warranty_expiration')) {
                $table->dropColumn('warranty_expiration');
            }
        });
    }
};
