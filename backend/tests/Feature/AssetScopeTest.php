<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use App\Models\User;
use App\Models\Company;
use App\Models\Asset;

class AssetScopeTest extends TestCase
{
    use RefreshDatabase;

    /** @test */
    public function system_admin_can_see_all_assets()
    {
        // Create two companies and assets
        $companyA = Company::factory()->create();
        $companyB = Company::factory()->create();

        Asset::factory()->create(["company_id" => $companyA->id]);
        Asset::factory()->create(["company_id" => $companyB->id]);

        // Create a system_admin user and give role
        $user = User::factory()->create();
        $user->assignRole('system_admin');

        $this->actingAs($user, 'sanctum');

        $response = $this->getJson('/api/assets');
        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertCount(2, $data);
    }

    /** @test */
    public function super_admin_sees_only_their_companies_assets()
    {
        $companyA = Company::factory()->create();
        $companyB = Company::factory()->create();

        Asset::factory()->create(["company_id" => $companyA->id]);
        Asset::factory()->create(["company_id" => $companyB->id]);

        $user = User::factory()->create();
        $user->assignRole('super_admin');
        // attach user to companyB only
        $user->companies()->attach($companyB->id);

        $this->actingAs($user, 'sanctum');

        $response = $this->getJson('/api/assets');
        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals($companyB->id, $data[0]['company']['id']);
    }
}
