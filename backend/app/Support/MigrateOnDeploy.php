<?php

namespace App\Support;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Runs pending migrations once per set of migration files, on the first
 * request a fresh deploy serves. Vercel has no release step where
 * `php artisan migrate` could run, and its database secrets cannot be
 * pulled to a laptop.
 *
 * Cost per request: one file check in /tmp. Only a new instance, or a deploy
 * with new migration files, reaches the database.
 */
class MigrateOnDeploy
{
    public static function run(): void
    {
        $files = glob(database_path('migrations/*.php')) ?: [];
        $key = 'migrated:'.md5(implode('|', array_map('basename', $files)));
        $flag = sys_get_temp_dir().'/nexus-'.$key;

        if (is_file($flag)) {
            return;
        }

        try {
            if (! Cache::get($key)) {
                Cache::lock('nexus-migrate', 120)->block(60, function () use ($key) {
                    if (! Cache::get($key)) {
                        Artisan::call('migrate', ['--force' => true]);
                        Cache::forever($key, true);
                    }
                });
            }
            @touch($flag);
        } catch (Throwable $e) {
            // The page still renders; the next request tries again.
            Log::error('Migrate on deploy failed: '.$e->getMessage());
        }
    }
}
