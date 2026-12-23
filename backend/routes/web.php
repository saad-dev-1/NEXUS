<?php

use App\Http\Controllers\MediaController;
use Illuminate\Support\Facades\Route;

// Product photos kept in the database (Vercel)
Route::get('/media/{path}', [MediaController::class, 'show'])->where('path', '[A-Za-z0-9/_.-]+');

Route::get('/', function () {
    return view('welcome');
});
