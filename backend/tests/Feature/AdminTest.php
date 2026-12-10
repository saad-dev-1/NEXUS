<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function actingAsAdmin(): User
    {
        $admin = User::where('is_admin', true)->firstOrFail();
        Sanctum::actingAs($admin);

        return $admin;
    }

    public function test_customers_cannot_open_the_admin_api(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->getJson('/api/v1/admin/orders')->assertForbidden();
    }

    public function test_dashboard_returns_store_stats(): void
    {
        $this->actingAsAdmin();

        $this->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.products', 20)
            ->assertJsonCount(14, 'data.revenue_last_14_days');
    }

    public function test_admin_can_create_update_and_delete_a_product_with_an_image(): void
    {
        $this->actingAsAdmin();
        $category = Category::where('slug', 'audio')->first();

        $created = $this->post('/api/v1/admin/products', [
            'name' => 'Test Buds',
            'category_id' => $category->id,
            'price' => 3000,
            'sale_price' => 2500,
            'stock_quantity' => 7,
            'is_active' => '1',
            'image' => UploadedFile::fake()->image('buds.jpg', 600, 600),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'test-buds')
            ->assertJsonPath('data.effective_price', 2500)
            ->json('data');

        $this->assertStringContainsString('/images/products/test-buds-', $created['primary_image']['image_path']);
        File::delete(public_path(parse_url($created['primary_image']['image_path'], PHP_URL_PATH)));

        $this->postJson("/api/v1/admin/products/{$created['id']}", [
            'name' => 'Test Buds', 'category_id' => $category->id, 'price' => 3000, 'stock_quantity' => 3,
        ])->assertOk()->assertJsonPath('data.stock_quantity', 3)->assertJsonPath('data.sale_price', null);

        $this->postJson("/api/v1/admin/products/{$created['id']}", [
            'name' => 'Test Buds', 'category_id' => $category->id, 'price' => 3000, 'sale_price' => 4000, 'stock_quantity' => 3,
        ])->assertStatus(422);

        $this->deleteJson("/api/v1/admin/products/{$created['id']}")->assertOk();
        $this->getJson('/api/v1/products/test-buds')->assertNotFound();
    }

    public function test_order_status_moves_forward_and_cancelling_restores_stock(): void
    {
        $customer = User::factory()->create();
        $address = $customer->addresses()->create([
            'full_name' => 'Buyer', 'phone' => '03001234567', 'address_line_1' => 'House 1',
            'city' => 'Lahore', 'country' => 'Pakistan', 'is_default' => true,
        ]);
        $product = Product::where('slug', 'pulse-smartwatch')->first();
        $stock = $product->stock_quantity;

        Sanctum::actingAs($customer);
        $this->postJson('/api/v1/cart/add', ['product_id' => $product->id, 'quantity' => 2]);
        $orderId = $this->postJson('/api/v1/orders', ['address_id' => $address->id, 'payment_method' => 'cod'])->json('data.id');

        $this->actingAsAdmin();
        $this->patchJson("/api/v1/admin/orders/{$orderId}/status", ['status' => 'delivered'])->assertStatus(422);
        $this->patchJson("/api/v1/admin/orders/{$orderId}/status", ['status' => 'confirmed'])->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->patchJson("/api/v1/admin/orders/{$orderId}/status", ['status' => 'cancelled'])->assertOk();

        $this->assertSame($stock, $product->fresh()->stock_quantity);
        $this->getJson('/api/v1/admin/orders?status=cancelled')->assertJsonPath('data.meta.total', 1);
    }

    public function test_delivered_cod_orders_are_marked_paid(): void
    {
        $customer = User::factory()->create();
        $address = $customer->addresses()->create([
            'full_name' => 'Buyer', 'phone' => '03001234567', 'address_line_1' => 'House 1',
            'city' => 'Lahore', 'country' => 'Pakistan', 'is_default' => true,
        ]);
        Sanctum::actingAs($customer);
        $this->postJson('/api/v1/cart/add', ['product_id' => Product::first()->id, 'quantity' => 1]);
        $orderId = $this->postJson('/api/v1/orders', ['address_id' => $address->id, 'payment_method' => 'cod'])->json('data.id');

        $this->actingAsAdmin();
        foreach (['confirmed', 'shipped', 'delivered'] as $status) {
            $this->patchJson("/api/v1/admin/orders/{$orderId}/status", ['status' => $status])->assertOk();
        }

        $this->getJson("/api/v1/admin/orders/{$orderId}")->assertJsonPath('data.payment_status', 'paid');
        $this->getJson('/api/v1/admin/dashboard')->assertOk()->assertJsonCount(1, 'data.recent_orders');
    }
}
