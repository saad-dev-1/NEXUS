<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $admin = $request->user();
        $orders = fn () => Order::visibleTo($admin);
        $paid = $orders()->where('status', '!=', 'cancelled');

        $revenueByDay = $orders()->where('status', '!=', 'cancelled')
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
            'orders' => $orders()->count(),
            'pending_orders' => $orders()->where('status', 'pending')->count(),
            'customers' => User::where('is_admin', false)->when($admin->is_demo, fn ($q) => $q->where('is_demo', true))->count(),
            'products' => Product::count(),
            'orders_by_status' => $orders()->toBase()->selectRaw('status, count(*) as orders_count')->groupBy('status')->pluck('orders_count', 'status')->map(fn ($n) => (int) $n),
            'revenue_last_14_days' => $days,
            'low_stock' => Product::where('manage_stock', true)->where('stock_quantity', '<=', 5)
                ->orderBy('stock_quantity')->limit(6)->get(['id', 'name', 'slug', 'stock_quantity']),
            'recent_orders' => OrderResource::collection($orders()->with(['items.product', 'coupon', 'payment', 'shipment'])->latest()->limit(6)->get()),
        ]);
    }
}
