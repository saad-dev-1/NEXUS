<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return $this->ok($this->cartResource($request));
    }

    public function add(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_quantity_per_item')],
        ]);

        $product = Product::active()->findOrFail($data['product_id']);
        $max = $product->maxPurchasable();

        if ($max < 1) {
            return $this->fail("{$product->name} is out of stock.");
        }

        $item = $this->cart($request)->items()->firstOrNew(['product_id' => $product->id]);

        if ($item->exists && $item->quantity >= $max) {
            return $this->fail("You can buy up to {$max} of {$product->name}.");
        }

        $wanted = ($item->exists ? $item->quantity : 0) + ($data['quantity'] ?? 1);
        $item->fill(['quantity' => min($wanted, $max), 'price' => $product->effectivePrice()])->save();

        return $this->ok($this->cartResource($request), 'Added to cart');
    }

    public function update(Request $request, CartItem $item): JsonResponse
    {
        $this->authorizeItem($request, $item);

        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1']]);
        $max = $item->product->maxPurchasable();

        if ($max < 1) {
            return $this->fail("{$item->product->name} is out of stock.");
        }

        $item->update([
            'quantity' => min($data['quantity'], $max),
            'price' => $item->product->effectivePrice(),
        ]);

        return $this->ok($this->cartResource($request));
    }

    public function remove(Request $request, CartItem $item): JsonResponse
    {
        $this->authorizeItem($request, $item);
        $item->delete();

        return $this->ok($this->cartResource($request), 'Removed from cart');
    }

    public function clear(Request $request): JsonResponse
    {
        $this->cart($request)->items()->delete();

        return $this->ok($this->cartResource($request), 'Cart cleared');
    }

    private function cart(Request $request): Cart
    {
        return Cart::firstOrCreate(['user_id' => $request->user()->id]);
    }

    private function cartResource(Request $request): CartResource
    {
        $cart = $this->cart($request)->load([
            'items' => fn ($q) => $q->oldest(),
            'items.product' => fn ($q) => $q->active()->with(['category', 'images', 'primaryImage']),
        ]);

        return new CartResource($cart);
    }

    private function authorizeItem(Request $request, CartItem $item): void
    {
        $item->loadMissing(['cart', 'product']);
        abort_unless($item->cart?->user_id === $request->user()->id, 404);
    }
}
