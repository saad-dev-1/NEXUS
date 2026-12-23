<?php

namespace Tests\Feature;

use App\Mail\VerifyEmailCode;
use App\Models\Category;
use App\Models\StoredImage;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class AccountAndOperationsTest extends TestCase
{
    use RefreshDatabase;

    private function signUp(): array
    {
        $res = $this->postJson('/api/v1/register', [
            'name' => 'Amna', 'email' => 'amna@example.com',
            'password' => 'password1', 'password_confirmation' => 'password1',
        ])->assertCreated()->assertJsonPath('data.user.email_verified', false);

        return [User::where('email', 'amna@example.com')->sole(), $res->json('data.token')];
    }

    private function sentCode(): string
    {
        $code = null;
        Mail::assertSent(VerifyEmailCode::class, function ($mail) use (&$code) {
            $code = $mail->code;

            return true;
        });

        return $code;
    }

    public function test_sign_up_emails_a_code_and_ordering_waits_for_it(): void
    {
        Mail::fake();
        [$user, $token] = $this->signUp();
        $auth = ['Authorization' => "Bearer {$token}"];

        $this->postJson('/api/v1/orders', [], $auth)->assertForbidden()->assertJsonPath('code', 'email_unverified');
        $this->postJson('/api/v1/reviews', [], $auth)->assertForbidden();

        $this->postJson('/api/v1/email/verify', ['code' => '000000'], $auth)->assertUnprocessable();
        $this->postJson('/api/v1/email/verify', ['code' => $this->sentCode()], $auth)
            ->assertOk()->assertJsonPath('data.email_verified', true);

        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->postJson('/api/v1/orders', [], $auth)->assertUnprocessable(); // now only the form is checked
    }

    public function test_a_code_stops_working_after_five_wrong_tries(): void
    {
        Mail::fake();
        [, $token] = $this->signUp();
        $auth = ['Authorization' => "Bearer {$token}"];
        $code = $this->sentCode();

        foreach (range(1, 5) as $i) {
            $this->postJson('/api/v1/email/verify', ['code' => '11111'.$i], $auth);
        }

        $this->postJson('/api/v1/email/verify', ['code' => $code], $auth)->assertUnprocessable();
    }

    public function test_a_new_code_can_be_requested(): void
    {
        Mail::fake();
        [, $token] = $this->signUp();

        $this->postJson('/api/v1/email/resend', [], ['Authorization' => "Bearer {$token}"])->assertOk();

        Mail::assertSent(VerifyEmailCode::class, 2);
    }

    public function test_with_verification_off_new_accounts_are_confirmed_at_once(): void
    {
        Mail::fake();
        config(['shop.email_verification' => false]);

        $this->postJson('/api/v1/register', [
            'name' => 'Amna', 'email' => 'amna@example.com', 'password' => 'password1', 'password_confirmation' => 'password1',
        ])->assertCreated()->assertJsonPath('data.user.email_verified', true);

        Mail::assertNothingSent();
    }

    public function test_on_vercel_product_photos_are_kept_in_the_database(): void
    {
        config(['shop.image_store' => 'database']);
        $this->seed(DatabaseSeeder::class);
        Sanctum::actingAs(User::where('is_admin', true)->firstOrFail());

        $created = $this->post('/api/v1/admin/products', [
            'name' => 'Cloud Buds', 'category_id' => Category::where('slug', 'audio')->value('id'),
            'price' => 3000, 'stock_quantity' => 7, 'is_active' => '1',
            'image' => UploadedFile::fake()->image('buds.png', 300, 300),
        ], ['Accept' => 'application/json'])->assertCreated()->json('data');

        $path = parse_url($created['primary_image']['image_path'], PHP_URL_PATH);
        $this->assertStringStartsWith('/api/v1/media/products/cloud-buds-', $path);
        $this->assertSame(1, StoredImage::count());

        $this->get($path)->assertOk()->assertHeader('Content-Type', 'image/png')
            ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public');
        $this->get('/api/v1/media/products/nothing-here.png')->assertNotFound();
    }

    public function test_server_errors_and_browser_crashes_email_the_owner(): void
    {
        config(['app.error_alerts' => true, 'app.alert_email' => 'owner@example.com']);
        Route::get('/api/v1/boom-test', fn () => throw new RuntimeException('Something broke'));

        $this->getJson('/api/v1/boom-test')->assertStatus(500);
        $this->getJson('/api/v1/boom-test')->assertStatus(500);
        $this->postJson('/api/v1/client-errors', ['message' => 'x is undefined', 'url' => '/shop'])->assertNoContent();
        $this->postJson('/api/v1/client-errors', [])->assertUnprocessable();

        $subjects = collect(app('mailer')->getSymfonyTransport()->messages())
            ->map(fn ($m) => $m->getOriginalMessage()->getSubject())->values()->all();

        $this->assertCount(2, $subjects);
        $this->assertStringContainsString('RuntimeException: Something broke', $subjects[0]);
        $this->assertStringContainsString('Browser error: x is undefined', $subjects[1]);
    }

    public function test_a_mail_failure_gives_a_clear_message_not_a_server_error(): void
    {
        Mail::fake();
        [, $token] = $this->signUp();
        Mail::shouldReceive('to')->andThrow(new RuntimeException('SMTP login failed'));

        $this->postJson('/api/v1/email/resend', [], ['Authorization' => "Bearer {$token}"])
            ->assertStatus(503)
            ->assertJsonPath('message', 'We could not send the email right now. Please try again in a few minutes.');
    }
}
