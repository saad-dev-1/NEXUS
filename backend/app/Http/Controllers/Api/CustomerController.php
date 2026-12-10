<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ReviewResource;
use App\Models\Coupon;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coupons, wishlist and reviews for a logged-in customer. */
class CustomerController extends Controller
{
    public function validateCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);

        $coupon = Coupon::where('code', strtoupper(trim($data['code'])))->first();

        if (! $coupon) {
            return $this->fail('This coupon code does not exist.');
        }

        if ($problem = $coupon->problemFor((float) $data['subtotal'])) {
            return $this->fail($problem);
        }

        return $this->ok([
            'code' => $coupon->code,
            'type' => $coupon->type,
            'value' => (float) $coupon->value,
            'discount' => $coupon->discountFor((float) $data['subtotal']),
        ], 'Coupon applied');
    }

    public function wishlist(Request $request): JsonResponse
    {
        $products = Product::active()
            ->withRatings()
            ->with(['category', 'images', 'primaryImage'])
            ->whereIn('id', $request->user()->wishlist()->select('product_id'))
            ->get();

        return $this->ok(ProductResource::collection($products));
    }

    public function toggleWishlist(Request $request): JsonResponse
    {
        $data = $request->validate(['product_id' => ['required', 'integer', 'exists:products,id']]);
        $user = $request->user();

        $existing = $user->wishlist()->where('product_id', $data['product_id'])->first();
        if ($existing) {
            $existing->delete();

            return $this->ok(['in_wishlist' => false], 'Removed from wishlist');
        }

        $user->wishlist()->create(['product_id' => $data['product_id']]);

        return $this->ok(['in_wishlist' => true], 'Saved to wishlist');
    }

    public function removeFromWishlist(Request $request, int $productId): JsonResponse
    {
        $request->user()->wishlist()->where('product_id', $productId)->delete();

        return $this->ok(['in_wishlist' => false], 'Removed from wishlist');
    }

    public function storeReview(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'title' => ['nullable', 'string', 'max:100'],
            'comment' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $product = Product::active()->findOrFail($data['product_id']);

        if ($user->reviews()->where('product_id', $product->id)->exists()) {
            return $this->fail('You have already reviewed this product.');
        }

        // A delivered order containing this product makes it a "Verified buyer" review.
        $orderId = $user->orders()
            ->where('status', 'delivered')
            ->whereHas('items', fn ($q) => $q->where('product_id', $product->id))
            ->value('id');

        $approved = (bool) config('shop.auto_approve_reviews');

        $review = $user->reviews()->create([
            ...$data,
            'order_id' => $orderId,
            'is_approved' => $approved,
        ]);

        return $this->ok(
            new ReviewResource($review->load('user')),
            $approved ? 'Thanks! Your review is now live.' : 'Thanks! Your review will appear after approval.',
            201
        );
    }

    public function myReviews(Request $request): JsonResponse
    {
        $reviews = $request->user()->reviews()->with(['user', 'product'])->latest()->get();

        return $this->ok(ReviewResource::collection($reviews));
    }
}
