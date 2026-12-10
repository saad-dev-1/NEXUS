<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\DemoStore;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDemoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        config(['shop.demo_enabled' => true]);
    }

    /** Log in to the demo and return the auth header, like the frontend does. */
    private function demoHeaders(): array
    {
        $token = $this->postJson('/api/v1/demo/admin')->assertOk()->json('data.token');

        return ['Authorization' => "Bearer {$token}"];
    }

    private function realOrder(): Order
    {
        $customer = User::factory()->create(['name' => 'Real Visitor']);

        return Order::forceCreate([
            'order_number' => 'ORD-REAL0001', 'user_id' => $customer->id, 'customer_name' => 'Real Visitor',
            'customer_email' => $customer->email, 'customer_phone' => '03111111111', 'shipping_address' => 'Real street',
            'subtotal' => 5000, 'discount' => 0, 'shipping_charges' => 0, 'total' => 5000,
            'status' => 'pending', 'payment_status' => 'pending', 'payment_method' => 'cod',
        ]);
    }

    public function test_demo_is_off_unless_enabled(): void
    {
        config(['shop.demo_enabled' => false]);

        $this->postJson('/api/v1/demo/admin')->assertNotFound();
    }

    public function test_demo_login_gives_a_read_only_admin_with_sample_orders(): void
    {
        $response = $this->postJson('/api/v1/demo/admin')
            ->assertOk()
            ->assertJsonPath('data.user.is_admin', true)
            ->assertJsonPath('data.user.is_demo', true);

        $this->assertNotNull(User::where('email', DemoStore::ADMIN_EMAIL)->first()->tokens()->first()->expires_at);

        $this->withHeaders(['Authorization' => 'Bearer '.$response->json('data.token')])
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.orders', 24)
            ->assertJsonPath('data.customers', 8);
    }

    public function test_demo_admin_never_sees_real_customers_orders(): void
    {
        $real = $this->realOrder();
        $headers = $this->demoHeaders();

        $orders = $this->withHeaders($headers)->getJson('/api/v1/admin/orders?per_page=100')->assertOk()->json('data.data');
        $this->assertNotContains('ORD-REAL0001', array_column($orders, 'order_number'));
        $this->withHeaders($headers)->getJson("/api/v1/admin/orders/{$real->id}")->assertNotFound();

        $dashboard = $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard')->json('data');
        $this->assertNotContains('ORD-REAL0001', array_column($dashboard['recent_orders'], 'order_number'));
    }

    public function test_real_admin_still_sees_every_order(): void
    {
        $this->demoHeaders(); // builds the sample orders
        $this->realOrder();
        $admin = User::where('is_admin', true)->where('is_demo', false)->first();

        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/dashboard')->assertJsonPath('data.orders', 25);
    }

    public function test_demo_admin_cannot_change_anything(): void
    {
        $headers = $this->demoHeaders();
        $product = Product::first();
        $order = Order::visibleTo(User::where('email', DemoStore::ADMIN_EMAIL)->first())->where('status', 'pending')->first();

        $this->withHeaders($headers)->deleteJson("/api/v1/admin/products/{$product->id}")->assertForbidden();
        $this->withHeaders($headers)->patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'confirmed'])->assertForbidden();
        $this->withHeaders($headers)->putJson('/api/v1/profile', ['name' => 'Hacked'])->assertForbidden();

        $this->assertNotSoftDeleted($product);
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_demo_admin_can_still_use_their_own_cart(): void
    {
        $this->withHeaders($this->demoHeaders())
            ->postJson('/api/v1/cart/add', ['product_id' => Product::first()->id, 'quantity' => 1])
            ->assertOk();
    }

    public function test_sample_orders_are_rebuilt_once_they_are_old(): void
    {
        $this->demoHeaders();
        $admin = User::where('email', DemoStore::ADMIN_EMAIL)->first();
        Order::visibleTo($admin)->update(['created_at' => now()->subDays(20)]);

        $this->demoHeaders();

        $this->assertSame(24, Order::visibleTo($admin)->count());
        $this->assertTrue(Order::visibleTo($admin)->where('created_at', '>=', now()->startOfDay())->exists());
    }
}
