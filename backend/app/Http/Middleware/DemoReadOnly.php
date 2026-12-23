<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Demo accounts can look at everything but change nothing that others see.
 * They may still use their own cart and wishlist, check a coupon and log out.
 */
class DemoReadOnly
{
    private const ALLOWED = ['api/v1/logout', 'api/v1/cart', 'api/v1/cart/*', 'api/v1/wishlist', 'api/v1/wishlist/*', 'api/v1/coupons/validate', 'api/v1/client-errors'];

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->is_demo && ! $request->isMethodSafe() && ! $request->is(...self::ALLOWED)) {
            return response()->json([
                'success' => false,
                'message' => 'This is a read-only demo, so changes are not saved. Run NEXUS locally to try editing.',
            ], 403);
        }

        return $next($request);
    }
}
