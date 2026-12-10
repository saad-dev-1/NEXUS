<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NewsletterController extends Controller
{
    /** The welcome coupon new subscribers get. */
    public const WELCOME_COUPON = 'WELCOME10';

    public function subscribe(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email:rfc', 'max:255']]);

        $subscriber = NewsletterSubscriber::firstOrCreate(['email' => strtolower($data['email'])]);

        return $this->ok(
            ['coupon' => self::WELCOME_COUPON],
            $subscriber->wasRecentlyCreated
                ? "You're in! Use code ".self::WELCOME_COUPON.' for 10% off your first order.'
                : "You're already subscribed. Your code is ".self::WELCOME_COUPON.'.',
            $subscriber->wasRecentlyCreated ? 201 : 200
        );
    }
}
