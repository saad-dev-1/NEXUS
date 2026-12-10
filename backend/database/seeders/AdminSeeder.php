<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Creates the store admin. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env;
 * the defaults are for local use only.
 */
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::firstOrNew(['email' => env('ADMIN_EMAIL', 'admin@nexus.test')]);

        if (! $user->exists) {
            $user->fill(['name' => 'NEXUS Admin', 'password' => env('ADMIN_PASSWORD', 'nexus-admin-2026')]);
        }

        $user->forceFill(['is_admin' => true])->save();
    }
}
