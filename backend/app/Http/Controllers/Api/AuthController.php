<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = User::create($data);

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

        $user = User::where('email', $data['email'])->first();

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
                'password' => ['required', 'confirmed', Password::min(8)],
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
}
