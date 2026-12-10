<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Address $address;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);

        $this->user = User::factory()->create();
        $this->address = $this->user->addresses()->create([
            'full_name' => 'Test Buyer', 'phone' => '03001234567', 'address_line_1' => 'House 1',
            'city' => 'Lahore', 'state' => 'Punjab', 'postal_code' => '54000', 'country' => 'Pakistan', 'is_default' => true,
        ]);
        Sanctum::actingAs($this->user);
    }

    public function test_register_and_login_return_a_token(): void
    {
        $this->postJson('/api/v1/register', [
            'name' => 'New Buyer', 'email' => 'new@example.com', 'password' => 'secret123', 'password_confirmation' => 'secret123',
        ])->assertCreated()->assertJsonStructure(['data' => ['user' => ['id', 'email'], 'token']]);

        $this->postJson('/api/v1/login', ['email' => 'new@example.com', 'password' => 'wrong'])->assertStatus(422);
        $this->postJson('/api/v1/login', ['email' => 'new@example.com', 'password' => 'secret123'])->assertOk();
    }

    public function test_guests_cannot_reach_the_cart(): void
    {
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', '')->getJson('/api/v1/cart')->assertUnauthorized()->assertJsonPath('success', false);
    }

    public function test_full_checkout_with_coupon_decrements_stock(): void
    {
        $headphones = Product::where('slug', 'soundpro-wireless-headphones')->first();
        $stock = $headphones->stock_quantity;

        $this->postJson('/api/v1/cart/add', ['product_id' => $headphones->id, 'quantity' => 2])
            ->assertOk()
            ->assertJsonPath('data.subtotal', 24998);

        $order = $this->postJson('/api/v1/orders', [
            'address_id' => $this->address->id, 'payment_method' => 'cod', 'coupon_code' => 'WELCOME10',
        ])->assertCreated()
            ->assertJsonPath('data.subtotal', 24998)
            ->assertJsonPath('data.discount', 1000)
            ->assertJsonPath('data.shipping_charges', 0)
            ->assertJsonPath('data.total', 23998)
            ->json('data');

        $this->assertSame($stock - 2, $headphones->fresh()->stock_quantity);
        $this->assertSame(1, Coupon::where('code', 'WELCOME10')->value('used_count'));
        $this->getJson('/api/v1/cart')->assertJsonPath('data.items_count', 0);

        $this->postJson("/api/v1/orders/{$order['id']}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertSame($stock, $headphones->fresh()->stock_quantity);
        $this->assertSame(0, Coupon::where('code', 'WELCOME10')->value('used_count'));
    }

    public function test_small_orders_pay_shipping(): void
    {
        $cable = Product::where('slug', 'flexcharge-usb-c-cable')->first();
        $this->postJson('/api/v1/cart/add', ['product_id' => $cable->id, 'quantity' => 1]);

        $this->postJson('/api/v1/orders', ['address_id' => $this->address->id, 'payment_method' => 'cod'])
            ->assertCreated()
            ->assertJsonPath('data.shipping_charges', (int) config('shop.shipping_cost'))
            ->assertJsonPath('data.total', 1199 + (int) config('shop.shipping_cost'));
    }

    public function test_cannot_order_more_than_stock(): void
    {
        $product = Product::where('slug', 'keyforge-mechanical-keyboard')->first();
        $product->update(['stock_quantity' => 1]);

        $this->postJson('/api/v1/cart/add', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        $product->update(['stock_quantity' => 0]);

        $this->postJson('/api/v1/orders', ['address_id' => $this->address->id, 'payment_method' => 'cod'])->assertStatus(422);
        $this->assertSame(0, $this->user->orders()->count());
    }

    public function test_users_cannot_see_other_users_orders(): void
    {
        $product = Product::first();
        $this->postJson('/api/v1/cart/add', ['product_id' => $product->id, 'quantity' => 1]);
        $orderId = $this->postJson('/api/v1/orders', ['address_id' => $this->address->id, 'payment_method' => 'cod'])->json('data.id');

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/v1/orders/{$orderId}")->assertNotFound();
        $this->postJson("/api/v1/orders/{$orderId}/cancel")->assertNotFound();
    }

    public function test_invoice_downloads_as_pdf(): void
    {
        $this->postJson('/api/v1/cart/add', ['product_id' => Product::first()->id, 'quantity' => 1]);
        $orderId = $this->postJson('/api/v1/orders', ['address_id' => $this->address->id, 'payment_method' => 'cod'])->json('data.id');

        $this->get("/api/v1/orders/{$orderId}/invoice")->assertOk()->assertHeader('content-type', 'application/pdf');
    }

    public function test_wishlist_toggle_and_one_review_per_product(): void
    {
        $product = Product::first();

        $this->postJson('/api/v1/wishlist/toggle', ['product_id' => $product->id])->assertJsonPath('data.in_wishlist', true);
        $this->getJson('/api/v1/wishlist')->assertJsonCount(1, 'data');
        $this->postJson('/api/v1/wishlist/toggle', ['product_id' => $product->id])->assertJsonPath('data.in_wishlist', false);

        $review = ['product_id' => $product->id, 'rating' => 5, 'title' => 'Great', 'comment' => 'Really good sound.'];
        $this->postJson('/api/v1/reviews', $review)->assertCreated();
        $this->postJson('/api/v1/reviews', $review)->assertStatus(422);
        $this->getJson("/api/v1/products/{$product->slug}")->assertJsonPath('data.approved_reviews_count', 1);
    }
}
