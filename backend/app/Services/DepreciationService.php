<?php

namespace App\Services;

use App\Models\Asset;
use Carbon\Carbon;

class DepreciationService
{
    /**
     * Calculate depreciation for an asset
     */
    public function calculate(Asset $asset): array
    {
        if ($asset->depreciation_method === 'none' || !$asset->purchase_price) {
            return [
                'current_value' => (float) $asset->purchase_price ?? 0,
                'total_depreciation' => 0,
                'annual_depreciation' => 0,
                'method' => 'none',
            ];
        }

        $method = $asset->depreciation_method;
        $yearsElapsed = $asset->purchase_date ? 
            Carbon::parse($asset->purchase_date)->diffInYears(now(), true) : 0;

        return match($method) {
            'linear' => $this->calculateLinear($asset, $yearsElapsed),
            'declining_balance' => $this->calculateDecliningBalance($asset, $yearsElapsed),
            'units_of_production' => $this->calculateUnitsOfProduction($asset),
            default => [
                'current_value' => (float) $asset->purchase_price,
                'total_depreciation' => 0,
                'annual_depreciation' => 0,
                'method' => $method,
            ],
        };
    }

    /**
     * Linear (straight-line) depreciation
     */
    protected function calculateLinear(Asset $asset, float $years): array
    {
        if (!$asset->useful_life_years || $asset->useful_life_years == 0) {
            return [
                'current_value' => (float) $asset->purchase_price,
                'total_depreciation' => 0,
                'annual_depreciation' => 0,
                'method' => 'linear',
            ];
        }

        $depreciableAmount = $asset->purchase_price - ($asset->salvage_value ?? 0);
        $annualDepreciation = $depreciableAmount / $asset->useful_life_years;
        $totalDepreciation = $annualDepreciation * min($years, $asset->useful_life_years);
        $currentValue = max(
            (float) ($asset->purchase_price - $totalDepreciation), 
            (float) ($asset->salvage_value ?? 0)
        );

        return [
            'current_value' => $currentValue,
            'total_depreciation' => (float) $totalDepreciation,
            'annual_depreciation' => (float) $annualDepreciation,
            'method' => 'linear',
            'years_elapsed' => $years,
            'useful_life_years' => $asset->useful_life_years,
        ];
    }

    /**
     * Declining balance depreciation
     */
    protected function calculateDecliningBalance(Asset $asset, float $years): array
    {
        if (!$asset->depreciation_rate || $asset->depreciation_rate == 0) {
            return [
                'current_value' => (float) $asset->purchase_price,
                'total_depreciation' => 0,
                'annual_depreciation' => 0,
                'method' => 'declining_balance',
            ];
        }

        $rate = $asset->depreciation_rate / 100;
        $currentValue = $asset->purchase_price;
        $annualDepreciation = 0;

        for ($i = 0; $i < floor($years); $i++) {
            $annualDepreciation = $currentValue * $rate;
            $currentValue -= $annualDepreciation;
        }

        // Partial year
        $partialYear = $years - floor($years);
        if ($partialYear > 0) {
            $annualDepreciation = $currentValue * $rate;
            $currentValue -= $annualDepreciation * $partialYear;
        }

        $currentValue = max((float) $currentValue, (float) ($asset->salvage_value ?? 0));
        $totalDepreciation = $asset->purchase_price - $currentValue;

        return [
            'current_value' => $currentValue,
            'total_depreciation' => (float) $totalDepreciation,
            'annual_depreciation' => (float) $annualDepreciation,
            'method' => 'declining_balance',
            'depreciation_rate' => $asset->depreciation_rate,
            'years_elapsed' => $years,
        ];
    }

    /**
     * Units of production depreciation
     */
    protected function calculateUnitsOfProduction(Asset $asset): array
    {
        if (!$asset->total_units || $asset->total_units == 0) {
            return [
                'current_value' => (float) $asset->purchase_price,
                'total_depreciation' => 0,
                'per_unit_depreciation' => 0,
                'method' => 'units_of_production',
            ];
        }

        $depreciableAmount = $asset->purchase_price - ($asset->salvage_value ?? 0);
        $perUnitDepreciation = $depreciableAmount / $asset->total_units;
        $totalDepreciation = $perUnitDepreciation * $asset->units_used;
        $currentValue = max(
            (float) ($asset->purchase_price - $totalDepreciation), 
            (float) ($asset->salvage_value ?? 0)
        );

        return [
            'current_value' => $currentValue,
            'total_depreciation' => (float) $totalDepreciation,
            'per_unit_depreciation' => (float) $perUnitDepreciation,
            'method' => 'units_of_production',
            'total_units' => $asset->total_units,
            'units_used' => $asset->units_used,
            'remaining_units' => $asset->total_units - $asset->units_used,
        ];
    }

    /**
     * Get depreciation schedule (year by year)
     */
    public function getSchedule(Asset $asset, int $years = null): array
    {
        $years = $years ?? $asset->useful_life_years ?? 10;
        $schedule = [];

        for ($i = 1; $i <= $years; $i++) {
            $yearDate = Carbon::parse($asset->purchase_date)->addYears($i);
            $asset->purchase_date = Carbon::parse($asset->purchase_date);
            
            // Temporarily adjust years for calculation
            $tempAsset = clone $asset;
            $yearsElapsed = $i;
            
            $depreciation = $this->calculate($tempAsset);
            
            $schedule[] = [
                'year' => $i,
                'date' => $yearDate->format('Y-m-d'),
                'book_value' => $depreciation['current_value'],
                'depreciation' => $depreciation['annual_depreciation'] ?? 0,
            ];
        }

        return $schedule;
    }
}
