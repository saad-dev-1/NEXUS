<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\DemoStore;
use App\Services\EmailCodes;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    public function register(Request $request, EmailCodes $codes): JsonResponse
    {
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $user = User::create($data);

        if (config('shop.email_verification')) {
            try {
                $codes->send($user);
            } catch (Throwable $e) {
                report($e); // they can ask for a new code
            }
        } else {
            $user->markEmailAsVerified();
        }

        return $this->ok([
            'user' => new UserResource($user),
            'token' => $user->createToken('web')->plainTextToken,
        ], 'Welcome to NEXUS!', 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::whereRaw('LOWER(email) = ?', [strtolower(trim($data['email']))])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'The email or password is incorrect.',
            ]);
        }

        return $this->ok([
            'user' => new UserResource($user),
            'token' => $user->createToken('web')->plainTextToken,
        ], 'Logged in');
    }

    /** Confirms the email address with the 6-digit code from the sign-up email. */
    public function verifyEmail(Request $request, EmailCodes $codes): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:10']]);
        $user = $request->user();

        if (! $user->email_verified_at) {
            if (! $codes->check($user, $data['code'])) {
                throw ValidationException::withMessages(['code' => 'That code is wrong or has expired. Check the email or ask for a new code.']);
            }
            $user->markEmailAsVerified();
        }

        return $this->ok(new UserResource($user->fresh()), 'Email confirmed. Thank you!');
    }

    public function resendCode(Request $request, EmailCodes $codes): JsonResponse
    {
        $user = $request->user();

        if (! $user->email_verified_at) {
            try {
                $codes->send($user);
            } catch (Throwable $e) {
                report($e);

                return $this->fail('We could not send the email right now. Please try again in a few minutes.', 503);
            }
        }

        return $this->ok(null, 'A new code is on its way to '.$user->email.'.');
    }

    /** One click into the read-only admin demo, with a token that expires in two hours. */
    public function demoAdmin(DemoStore $demo): JsonResponse
    {
        abort_unless(config('shop.demo_enabled'), 404);

        $demo->refreshIfStale();
        $admin = $demo->admin();
        $admin->tokens()->where('expires_at', '<', now())->delete();

        return $this->ok([
            'user' => new UserResource($admin),
            'token' => $admin->createToken('demo', ['*'], now()->addHours(2))->plainTextToken,
        ], 'Welcome to the NEXUS admin demo');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return $this->ok(null, 'Logged out');
    }

    public function profile(Request $request): JsonResponse
    {
        return $this->ok(new UserResource($request->user()));
    }

    /** Updates name/phone, or the password when password fields are sent. */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($request->filled('password')) {
            $data = $request->validate([
                'current_password' => ['required', 'current_password'],
                'password' => ['required', 'confirmed', Password::defaults()],
            ]);
            $user->update(['password' => $data['password']]);

            // Sign out other devices; keep this one.
            $user->tokens()->where('id', '!=', $user->currentAccessToken()?->id)->delete();

            return $this->ok(new UserResource($user), 'Password changed');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'regex:/^(\+92|0092|0)3\d{9}$/'],
        ], ['phone.regex' => 'Enter a valid mobile number, e.g. 03001234567.']);

        $user->update($data);

        return $this->ok(new UserResource($user), 'Profile updated');
    }

    /** Emails a reset link. Always answers the same way so emails can't be probed. */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        PasswordBroker::sendResetLink($request->only('email'));

        return $this->ok(null, 'If that email has an account, a reset link is on its way.');
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $status = PasswordBroker::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password])->save();
                $user->tokens()->delete(); // log out everywhere
                event(new PasswordReset($user));
            }
        );

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            return $this->fail('This reset link is invalid or has expired. Please request a new one.');
        }

        return $this->ok(null, 'Your password has been reset. You can log in now.');
    }
}
