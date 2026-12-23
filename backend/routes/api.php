<?php

use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\ClientErrorController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\NewsletterController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\MediaController;
use Illuminate\Support\Facades\Route;

// All routes are served under /api/v1 (see bootstrap/app.php).

Route::get('/health', fn () => ['success' => true, 'data' => ['status' => 'ok', 'time' => now()->toIso8601String()]]);

// ── Public storefront ──
Route::controller(CatalogController::class)->group(function () {
    Route::get('/categories', 'categories');
    Route::get('/categories/{slug}', 'category');
    Route::get('/products', 'products');
    Route::get('/products/{slug}', 'product');
    Route::get('/products/{slug}/reviews', 'reviews');
});

// Product photos kept in the database (Vercel). An API route, so no cookies are involved.
Route::get('/media/{path}', [MediaController::class, 'show'])->where('path', '[A-Za-z0-9/_.-]+');

// Crashes in shoppers' browsers, emailed to the owner
Route::post('/client-errors', [ClientErrorController::class, 'store'])->middleware('throttle:10,1');

// ── Auth and newsletter (rate limited against abuse) ──
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/demo/admin', [AuthController::class, 'demoAdmin']);
    Route::post('/newsletter', [NewsletterController::class, 'subscribe']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

// ── Store admin ──
Route::middleware(['auth:sanctum', 'demo.readonly', 'admin'])->prefix('admin')->group(function () {
    Route::get('/dashboard', Admin\DashboardController::class);
    Route::get('/products', [Admin\ProductController::class, 'index']);
    Route::post('/products', [Admin\ProductController::class, 'store']);
    // POST with a file upload: browsers can't send multipart PUT, so update is POST too.
    Route::post('/products/{product}', [Admin\ProductController::class, 'update']);
    Route::delete('/products/{product}', [Admin\ProductController::class, 'destroy']);
    Route::get('/orders', [Admin\OrderController::class, 'index']);
    Route::get('/orders/{order}', [Admin\OrderController::class, 'show']);
    Route::patch('/orders/{order}/status', [Admin\OrderController::class, 'updateStatus']);
});

// ── Logged-in customer ──
Route::middleware(['auth:sanctum', 'demo.readonly'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/email/verify', [AuthController::class, 'verifyEmail'])->middleware('throttle:10,1');
    Route::post('/email/resend', [AuthController::class, 'resendCode'])->middleware('throttle:3,1');

    Route::get('/cart', [CartController::class, 'show']);
    Route::post('/cart/add', [CartController::class, 'add']);
    Route::put('/cart/items/{item}', [CartController::class, 'update']);
    Route::delete('/cart/items/{item}', [CartController::class, 'remove']);
    Route::delete('/cart', [CartController::class, 'clear']);

    Route::apiResource('addresses', AddressController::class)->except('show');

    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store'])->middleware(['throttle:orders', 'verified.email']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);
    Route::get('/orders/{order}/track', [OrderController::class, 'track']);
    Route::post('/orders/{order}/pay', [OrderController::class, 'pay']);
    Route::get('/orders/{order}/invoice', [OrderController::class, 'invoice']);

    Route::post('/coupons/validate', [CustomerController::class, 'validateCoupon']);

    Route::get('/wishlist', [CustomerController::class, 'wishlist']);
    Route::post('/wishlist/toggle', [CustomerController::class, 'toggleWishlist']);
    Route::delete('/wishlist/{productId}', [CustomerController::class, 'removeFromWishlist'])->whereNumber('productId');

    Route::post('/reviews', [CustomerController::class, 'storeReview'])->middleware('verified.email');
    Route::get('/my-reviews', [CustomerController::class, 'myReviews']);
});
