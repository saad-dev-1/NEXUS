<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    private const RELATIONS = ['items.product', 'coupon', 'payment', 'shipment'];

    /** Which status an order may move to from each status. */
    private const NEXT = [
        'pending' => ['confirmed', 'cancelled'],
        'confirmed' => ['shipped', 'cancelled'],
        'shipped' => ['delivered'],
        'delivered' => [],
        'cancelled' => [],
    ];

    public function index(Request $request): JsonResponse
    {
        $orders = Order::visibleTo($request->user())->with(self::RELATIONS)
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($q) => $q
                ->whereLike('order_number', "%{$s}%")
                ->orWhereLike('customer_name', "%{$s}%")
                ->orWhereLike('customer_phone', "%{$s}%")))
            ->latest()
            ->paginate(min((int) $request->query('per_page', 20), 100));

        return $this->ok([
            'data' => OrderResource::collection($orders->items()),
            'meta' => ['current_page' => $orders->currentPage(), 'last_page' => $orders->lastPage(), 'total' => $orders->total()],
        ]);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->ensureVisible($request, $order);

        return $this->ok(new OrderResource($order->load(self::RELATIONS)));
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $this->ensureVisible($request, $order);
        $data = $request->validate(['status' => ['required', Rule::in(array_keys(self::NEXT))]]);
        $status = $data['status'];

        if (! in_array($status, self::NEXT[$order->status] ?? [], true)) {
            return $this->fail("An order that is {$order->status} cannot be marked {$status}.");
        }

        DB::transaction(function () use ($order, $status) {
            if ($status === 'cancelled') {
                $order->releaseStockAndCoupon();
            }

            $order->update(array_filter([
                'status' => $status,
                'confirmed_at' => $status === 'confirmed' ? now() : null,
                'shipped_at' => $status === 'shipped' ? now() : null,
                'delivered_at' => $status === 'delivered' ? now() : null,
                'cancelled_at' => $status === 'cancelled' ? now() : null,
                // Cash on delivery is collected when the parcel arrives.
                'payment_status' => $status === 'delivered' && $order->payment_method === 'cod' ? 'paid' : null,
            ]));
        });

        return $this->ok(new OrderResource($order->fresh()->load(self::RELATIONS)), "Order marked {$status}");
    }

    /** A demo admin gets a plain 404 for any order that is not sample data. */
    private function ensureVisible(Request $request, Order $order): void
    {
        abort_unless(Order::visibleTo($request->user())->whereKey($order->id)->exists(), 404);
    }
}
