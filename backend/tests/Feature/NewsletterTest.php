<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NewsletterTest extends TestCase
{
    use RefreshDatabase;

    public function test_subscribing_returns_the_welcome_coupon_once(): void
    {
        $this->postJson('/api/v1/newsletter', ['email' => 'Fan@Example.com'])
            ->assertCreated()
            ->assertJsonPath('data.coupon', 'WELCOME10');

        $this->postJson('/api/v1/newsletter', ['email' => 'fan@example.com'])->assertOk();
        $this->assertDatabaseCount('newsletter_subscribers', 1);
    }

    public function test_rejects_invalid_email(): void
    {
        $this->postJson('/api/v1/newsletter', ['email' => 'nope'])->assertStatus(422)->assertJsonPath('success', false);
    }
}
