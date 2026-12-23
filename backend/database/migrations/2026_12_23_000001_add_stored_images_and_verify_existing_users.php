<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Product photos uploaded on Vercel, whose disk does not keep files.
        Schema::create('stored_images', function (Blueprint $table) {
            $table->id();
            $table->string('path')->unique();
            $table->string('mime', 50);
            $table->longText('data'); // base64
            $table->timestamps();
        });

        // Accounts made before sign-up codes existed count as confirmed.
        DB::table('users')->whereNull('email_verified_at')->update(['email_verified_at' => now()]);
    }

    public function down(): void
    {
        Schema::dropIfExists('stored_images');
    }
};
