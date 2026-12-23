<?php

use App\Http\Middleware\DemoReadOnly;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureEmailIsVerified;
use App\Http\Middleware\SecurityHeaders;
use App\Support\ErrorAlerts;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        apiPrefix: 'api/v1',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['admin' => EnsureAdmin::class, 'demo.readonly' => DemoReadOnly::class, 'verified.email' => EnsureEmailIsVerified::class]);

        // Safety headers on every response; 120 requests a minute per user or IP on the API.
        $middleware->append(SecurityHeaders::class);
        $middleware->throttleApi();

        // Vercel's edge terminates HTTPS and sets X-Forwarded-* itself (overwriting any
        // a client sent), so trust it there: URLs come out as https and IPs are real.
        if (getenv('VERCEL')) {
            $middleware->trustProxies(at: '*');
        }
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Email the owner about errors on the live site (still logged as well).
        $exceptions->report(function (Throwable $e) {
            ErrorAlerts::exception($e);
        });

        // API errors use the same { success, message, errors } shape as normal responses.
        $isApi = fn (Request $request) => $request->is('api/*');

        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $isApi($request) || $request->expectsJson());

        $exceptions->render(function (ValidationException $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                return response()->json([
                    'success' => false,
                    'message' => collect($e->errors())->flatten()->first() ?? 'Please check the form.',
                    'errors' => $e->errors(),
                ], 422);
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                return response()->json(['success' => false, 'message' => 'Please log in to continue.'], 401);
            }
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                $message = ($e->getPrevious() instanceof ModelNotFoundException || $request->route()) ? 'Not found.' : 'This endpoint does not exist.';

                return response()->json(['success' => false, 'message' => $message], 404);
            }
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($isApi) {
            if ($isApi($request)) {
                $message = $e->getStatusCode() === 429
                    ? 'Too many attempts. Please wait a minute and try again.'
                    : ($e->getMessage() ?: 'Request failed.');

                return response()->json(['success' => false, 'message' => $message], $e->getStatusCode(), $e->getHeaders());
            }
        });
    })->create();

// On Vercel only /tmp is writable, so keep compiled views, cache, logs and PDF fonts there.
if (getenv('VERCEL')) {
    $storage = '/tmp/storage';
    foreach (['app/private', 'app/public', 'framework/cache/data', 'framework/views', 'logs', 'fonts'] as $dir) {
        if (! is_dir("$storage/$dir")) {
            mkdir("$storage/$dir", 0755, true);
        }
    }
    $app->useStoragePath($storage);
}

return $app;
