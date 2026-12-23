<?php

namespace App\Services;

use App\Mail\VerifyEmailCode;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;

/**
 * Six-digit codes that prove a customer owns their email address.
 * A code lasts 30 minutes and allows 5 tries; a new code replaces the old one.
 */
class EmailCodes
{
    public const MINUTES = 30;

    public const TRIES = 5;

    public function send(User $user): void
    {
        $code = (string) random_int(100000, 999999);

        Cache::put($this->key($user), ['hash' => $this->hash($user, $code), 'tries' => 0], now()->addMinutes(self::MINUTES));

        Mail::to($user->email)->send(new VerifyEmailCode($user, $code));
    }

    /** True when the code matches; it then cannot be used again. */
    public function check(User $user, string $code): bool
    {
        $entry = Cache::get($this->key($user));
        if (! $entry || $entry['tries'] >= self::TRIES) {
            return false;
        }

        if (! hash_equals($entry['hash'], $this->hash($user, trim($code)))) {
            $entry['tries']++;
            Cache::put($this->key($user), $entry, now()->addMinutes(self::MINUTES));

            return false;
        }

        Cache::forget($this->key($user));

        return true;
    }

    private function key(User $user): string
    {
        return "email-code:{$user->id}";
    }

    private function hash(User $user, string $code): string
    {
        return hash_hmac('sha256', $user->id.'|'.$user->email.'|'.$code, (string) config('app.key'));
    }
}
