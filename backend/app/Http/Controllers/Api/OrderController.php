<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\CheckoutException;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    private const RELATIONS = ['items.product', 'payment', 'shipment', 'coupon'];

    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()->orders()->with(self::RELATIONS)->latest()->get();

        return $this->ok(OrderResource::collection($orders));
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->authorizeOrder($request, $order);

        return $this->ok(new OrderResource($order->load(self::RELATIONS)));
    }

    /**
     * Places an order from the customer's cart on the server.
     * Prices, stock and the coupon are checked again here: numbers from the browser are never trusted.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'address_id' => ['required', Rule::exists('addresses', 'id')->where('user_id', $user->id)],
            'payment_method' => ['required', 'string', Rule::in(config('shop.payment_methods'))],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'payment_method.in' => 'Online payment is coming soon. Please choose Cash on Delivery.',
            'address_id.exists' => 'Please choose a delivery address.',
        ]);

        try {
            $order = DB::transaction(fn () => $this->placeOrder($user, $data));
        } catch (CheckoutException $e) {
            return $this->fail($e->getMessage());
        }

        return $this->ok(new OrderResource($order->load(self::RELATIONS)), 'Order placed', 201);
    }

    private function placeOrder($user, array $data): Order
    {
        $cart = Cart::where('user_id', $user->id)->with('items')->first();
        if (! $cart || $cart->items->isEmpty()) {
            throw new CheckoutException('Your cart is empty.');
        }

        // Lock the rows so two customers can't both buy the last unit.
        $products = Product::whereIn('id', $cart->items->pluck('product_id'))
            ->lockForUpdate()->get()->keyBy('id');

        $lines = [];
        foreach ($cart->items as $item) {
            $product = $products->get($item->product_id);
            if (! $product || ! $product->is_active) {
                throw new CheckoutException('An item in your cart is no longer available. Please review your cart.');
            }
            if ($product->manage_stock && $product->stock_quantity < $item->quantity) {
                $left = max(0, $product->stock_quantity);
                throw new CheckoutException($left
                    ? "Only {$left} left of {$product->name}. Please update your cart."
                    : "{$product->name} just sold out. Please remove it from your cart.");
            }
            $lines[] = [$product, $item->quantity, $product->effectivePrice()];
        }

        $subtotal = round(collect($lines)->sum(fn ($l) => $l[1] * $l[2]), 2);

        $coupon = null;
        $discount = 0.0;
        if (! empty($data['coupon_code'])) {
            $coupon = Coupon::where('code', strtoupper(trim($data['coupon_code'])))->lockForUpdate()->first();
            $problem = $coupon ? $coupon->problemFor($subtotal) : 'This coupon code does not exist.';
            if ($problem) {
                throw new CheckoutException($problem);
            }
            $discount = $coupon->discountFor($subtotal);
            $coupon->increment('used_count');
        }

        $shipping = $subtotal >= config('shop.free_shipping_threshold') ? 0 : config('shop.shipping_cost');
        $address = Address::findOrFail($data['address_id']);

        $order = Order::create([
            'order_number' => Order::generateNumber(),
            'user_id' => $user->id,
            'address_id' => $address->id,
            'coupon_id' => $coupon?->id,
            'customer_name' => $address->full_name,
            'customer_email' => $user->email,
            'customer_phone' => $address->phone,
            'shipping_address' => $address->oneLine(),
            'subtotal' => $subtotal,
            'discount' => $discount,
            'shipping_charges' => $shipping,
            'total' => round($subtotal - $discount + $shipping, 2),
            'status' => 'pending',
            'payment_status' => 'pending',
            'payment_method' => $data['payment_method'],
            'notes' => $data['notes'] ?? null,
        ]);

        foreach ($lines as [$product, $qty, $price]) {
            $order->items()->create([
                'product_id' => $product->id,
                'product_name' => $product->name,
                'product_sku' => $product->sku,
                'quantity' => $qty,
                'price' => $price,
                'subtotal' => round($qty * $price, 2),
            ]);
            if ($product->manage_stock) {
                $product->decrement('stock_quantity', $qty);
            }
        }

        $cart->items()->delete();

        return $order;
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $this->authorizeOrder($request, $order);

        if (! $order->isCancellable()) {
            return $this->fail("This order is already {$order->status} and can no longer be cancelled.");
        }

        DB::transaction(function () use ($order) {
            foreach ($order->items()->with('product')->get() as $item) {
                if ($item->product?->manage_stock) {
                    $item->product->increment('stock_quantity', $item->quantity);
                }
            }
            if ($order->coupon_id) {
                Coupon::whereKey($order->coupon_id)->where('used_count', '>', 0)->decrement('used_count');
            }
            $order->update(['status' => 'cancelled', 'cancelled_at' => now()]);
        });

        return $this->ok(new OrderResource($order->fresh()->load(self::RELATIONS)), 'Order cancelled');
    }

    public function track(Request $request, Order $order): JsonResponse
    {
        $this->authorizeOrder($request, $order);
        $order->load('shipment');

        return $this->ok([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'steps' => [
                ['key' => 'pending', 'label' => 'Order placed', 'at' => $order->created_at],
                ['key' => 'confirmed', 'label' => 'Confirmed', 'at' => $order->confirmed_at],
                ['key' => 'shipped', 'label' => 'On the way', 'at' => $order->shipped_at],
                ['key' => 'delivered', 'label' => 'Delivered', 'at' => $order->delivered_at],
            ],
            'shipment' => $order->shipment?->only(['courier', 'tracking_number', 'status', 'shipped_at', 'delivered_at']),
        ]);
    }

    /** No online gateway is connected yet: the order stays unpaid and is paid on delivery. */
    public function pay(Request $request, Order $order): JsonResponse
    {
        $this->authorizeOrder($request, $order);

        return $this->fail('Online payment is not available yet. Your order will be paid on delivery.');
    }

    public function invoice(Request $request, Order $order): Response
    {
        $this->authorizeOrder($request, $order);

        return Pdf::loadView('invoices.order', ['order' => $order->load(['items', 'coupon'])])
            ->setPaper('a4')
            ->setOption(['enable_font_subsetting' => true, 'default_font' => 'DejaVu Sans'])
            ->download("invoice-{$order->order_number}.pdf");
    }

    private function authorizeOrder(Request $request, Order $order): void
    {
        abort_unless($order->user_id === $request->user()->id, 404);
    }
}
