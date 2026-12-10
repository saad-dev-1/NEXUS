<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_health_check(): void
    {
        $this->getJson('/api/v1/health')->assertOk()->assertJsonPath('data.status', 'ok');
    }

    public function test_lists_the_full_catalog_with_pagination(): void
    {
        $this->getJson('/api/v1/products?per_page=50')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(20, 'data.data')
            ->assertJsonPath('data.meta.total', 20)
            ->assertJsonStructure(['data' => ['data' => [['id', 'name', 'slug', 'price', 'effective_price', 'in_stock', 'primary_image', 'category']]]]);
    }

    public function test_lists_categories_with_product_counts(): void
    {
        $response = $this->getJson('/api/v1/categories')->assertOk()->assertJsonCount(6, 'data');

        $this->assertSame(20, collect($response->json('data'))->sum('products_count'));
    }

    public function test_filters_by_category_and_search(): void
    {
        $this->getJson('/api/v1/products?category=wearables')->assertOk()->assertJsonPath('data.meta.total', 2);

        $names = collect($this->getJson('/api/v1/products?search=keyboard')->json('data.data'))->pluck('name');
        $this->assertContains('KeyForge Mechanical Keyboard', $names);
    }

    public function test_sorts_by_effective_price(): void
    {
        $prices = collect($this->getJson('/api/v1/products?sort=price_asc&per_page=50')->json('data.data'))->pluck('effective_price');

        $this->assertSame($prices->sort()->values()->all(), $prices->all());
    }

    public function test_shows_a_product_and_404s_for_unknown_slug(): void
    {
        $this->getJson('/api/v1/products/pulse-smartwatch')
            ->assertOk()
            ->assertJsonPath('data.name', 'Pulse Smartwatch')
            ->assertJsonPath('data.effective_price', 10999);

        $this->getJson('/api/v1/products/does-not-exist')->assertNotFound()->assertJsonPath('success', false);
    }

    public function test_seeder_is_idempotent(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->getJson('/api/v1/products')->assertJsonPath('data.meta.total', 20);
    }
}
