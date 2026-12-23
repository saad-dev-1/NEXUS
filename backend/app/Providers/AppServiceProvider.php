<?php

namespace App\Providers;

use App\Support\MigrateOnDeploy;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        if (config('shop.auto_migrate') && ! $this->app->runningInConsole()) {
            MigrateOnDeploy::run();
        }

        // Password reset emails link to the React app, not to Laravel.
        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim(config('app.frontend_url'), '/')
            .'/reset-password?token='.$token.'&email='.urlencode($user->email));

        // Catch lazy-loading (N+1 queries) while developing.
        Model::preventLazyLoading(! $this->app->isProduction());

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));

        // Login / register: slow down password guessing, per IP and per account.
        RateLimiter::for('auth', fn (Request $request) => array_filter([
            Limit::perMinute(10)->by('ip:'.$request->ip()),
            $request->filled('email') && is_string($request->input('email'))
                ? Limit::perMinute(5)->by('email:'.strtolower($request->input('email')))
                : null,
        ]));

        // Live passwords need letters and numbers too.
        Password::defaults(fn () => $this->app->isProduction() ? Password::min(8)->letters()->numbers() : Password::min(8));

        RateLimiter::for('orders', fn (Request $request) => Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()));
    }
}
