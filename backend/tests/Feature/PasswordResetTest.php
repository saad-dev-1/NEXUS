<?php

namespace Tests\Feature;

use App\Mail\OrderPlaced;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_reset_a_forgotten_password(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'forgot@example.com']);

        $this->postJson('/api/v1/forgot-password', ['email' => 'forgot@example.com'])->assertOk();
        $this->postJson('/api/v1/forgot-password', ['email' => 'nobody@example.com'])->assertOk(); // same answer

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n) use (&$token, $user) {
            $token = $n->token;
            $url = $n->toMail($user)->actionUrl;

            return str_starts_with($url, config('app.frontend_url').'/reset-password?token=');
        });

        $this->postJson('/api/v1/reset-password', [
            'token' => 'wrong', 'email' => 'forgot@example.com', 'password' => 'newpass123', 'password_confirmation' => 'newpass123',
        ])->assertStatus(422);

        $this->postJson('/api/v1/reset-password', [
            'token' => $token, 'email' => 'forgot@example.com', 'password' => 'newpass123', 'password_confirmation' => 'newpass123',
        ])->assertOk();

        $this->postJson('/api/v1/login', ['email' => 'forgot@example.com', 'password' => 'newpass123'])->assertOk();
    }

    public function test_order_confirmation_email_is_sent(): void
    {
        Mail::fake();
        $this->seed(DatabaseSeeder::class);
        $user = User::factory()->create();
        $address = $user->addresses()->create([
            'full_name' => 'Buyer', 'phone' => '03001234567', 'address_line_1' => 'House 1',
            'city' => 'Lahore', 'country' => 'Pakistan', 'is_default' => true,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/cart/add', ['product_id' => Product::first()->id, 'quantity' => 1]);
        $this->postJson('/api/v1/orders', ['address_id' => $address->id, 'payment_method' => 'cod'])->assertCreated();

        Mail::assertSent(OrderPlaced::class, fn (OrderPlaced $mail) => $mail->hasTo($user->email));
    }
}
