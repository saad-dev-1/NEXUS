<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_responses_carry_safety_headers(): void
    {
        $response = $this->getJson('/api/v1/health')->assertOk();

        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
        $response->assertHeaderMissing('X-Powered-By');
    }

    public function test_only_the_storefront_may_call_the_api_from_a_browser(): void
    {
        $this->getJson('/api/v1/health', ['Origin' => 'https://nexus-store-mu.vercel.app'])
            ->assertHeader('Access-Control-Allow-Origin', 'https://nexus-store-mu.vercel.app');

        $this->getJson('/api/v1/health', ['Origin' => 'https://evil.example'])
            ->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    public function test_users_cannot_make_themselves_admin(): void
    {
        $this->postJson('/api/v1/register', [
            'name' => 'Sneaky', 'email' => 'Sneaky@Example.com', 'is_admin' => true,
            'password' => 'password1', 'password_confirmation' => 'password1',
        ])->assertCreated();

        $user = User::sole();
        $this->assertFalse((bool) $user->is_admin);
        $this->assertSame('sneaky@example.com', $user->email);
    }

    public function test_passwords_are_stored_hashed_and_login_ignores_email_case(): void
    {
        $user = User::factory()->create(['email' => 'amna@example.com', 'password' => 'secret123']);

        $this->assertNotSame('secret123', $user->getRawOriginal('password'));
        $this->assertTrue(Hash::check('secret123', $user->getRawOriginal('password')));

        $this->postJson('/api/v1/login', ['email' => 'AMNA@example.com', 'password' => 'secret123'])->assertOk();
    }

    public function test_password_guessing_on_one_account_is_slowed_down(): void
    {
        User::factory()->create(['email' => 'amna@example.com']);

        foreach (range(1, 5) as $i) {
            $this->postJson('/api/v1/login', ['email' => 'amna@example.com', 'password' => "wrong{$i}"])->assertUnprocessable();
        }

        $this->postJson('/api/v1/login', ['email' => 'amna@example.com', 'password' => 'wrong6'])->assertStatus(429);
    }

    public function test_sign_in_tokens_expire(): void
    {
        $this->assertSame(60 * 24 * 30, config('sanctum.expiration'));
    }

    public function test_debug_is_never_on_in_production(): void
    {
        $saved = [$_SERVER, $_ENV];
        $_SERVER['APP_ENV'] = $_ENV['APP_ENV'] = 'production';
        $_SERVER['APP_DEBUG'] = $_ENV['APP_DEBUG'] = 'true';
        try {
            $config = require base_path('config/app.php');
        } finally {
            [$_SERVER, $_ENV] = $saved;
        }

        $this->assertFalse($config['debug']);
    }
}
