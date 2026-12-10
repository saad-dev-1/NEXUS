<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $paid = Order::where('status', '!=', 'cancelled');

        $revenueByDay = Order::where('status', '!=', 'cancelled')
            ->where('created_at', '>=', now()->subDays(13)->startOfDay())
            ->get(['total', 'created_at'])
            ->groupBy(fn ($o) => $o->created_at->toDateString())
            ->map(fn ($orders) => (float) $orders->sum('total'));

        $days = collect(range(13, 0))->map(function ($ago) use ($revenueByDay) {
            $date = now()->subDays($ago)->toDateString();

            return ['date' => $date, 'revenue' => $revenueByDay[$date] ?? 0];
        });

        return $this->ok([
            'revenue' => (float) (clone $paid)->sum('total'),
            'orders' => Order::count(),
            'pending_orders' => Order::where('status', 'pending')->count(),
            'customers' => User::where('is_admin', false)->count(),
            'products' => Product::count(),
            'orders_by_status' => Order::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'revenue_last_14_days' => $days,
            'low_stock' => Product::where('manage_stock', true)->where('stock_quantity', '<=', 5)
                ->orderBy('stock_quantity')->limit(6)->get(['id', 'name', 'slug', 'stock_quantity']),
            'recent_orders' => OrderResource::collection(Order::with(['items.product', 'coupon', 'payment', 'shipment'])->latest()->limit(6)->get()),
        ]);
    }
}
