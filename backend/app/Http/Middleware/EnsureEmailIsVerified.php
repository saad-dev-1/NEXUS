<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Ordering and reviewing need a confirmed email address. */
class EnsureEmailIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (config('shop.email_verification') && $user && ! $user->email_verified_at) {
            return response()->json([
                'success' => false,
                'code' => 'email_unverified',
                'message' => 'Please confirm your email address first. We sent a 6-digit code to '.$user->email.'.',
            ], 403);
        }

        return $next($request);
    }
}
