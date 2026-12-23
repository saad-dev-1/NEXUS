<?php

namespace App\Services;

use App\Models\Address;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * The read-only admin demo: a demo admin, a few sample customers and two weeks of
 * sample orders. The orders are rebuilt once a day, when someone opens the demo,
 * so the dashboard always shows recent activity without a scheduler.
 */
class DemoStore
{
    public const ADMIN_EMAIL = 'demo-admin@nexus-store.demo';

    private const CUSTOMERS = [
        ['Ayesha Khan', 'Lahore', 'House 14, Street 7, DHA Phase 5'],
        ['Bilal Ahmed', 'Karachi', 'Flat 302, Clifton Block 2'],
        ['Hira Malik', 'Islamabad', 'House 9, Street 21, F-8/3'],
        ['Usman Tariq', 'Rawalpindi', 'House 55, Satellite Town'],
        ['Fatima Noor', 'Faisalabad', 'House 120, Madina Town'],
        ['Hamza Sheikh', 'Multan', 'House 6, Gulgasht Colony'],
        ['Zainab Ali', 'Peshawar', 'House 31, Hayatabad Phase 3'],
        ['Saad Raza', 'Lahore', 'House 88, Johar Town Block G'],
    ];

    /** Day offset (0 = today) and status of each sample order, newest first. */
    private const ORDERS = [
        [0, 'pending'], [0, 'pending'], [0, 'confirmed'], [1, 'pending'], [1, 'confirmed'],
        [1, 'shipped'], [2, 'shipped'], [2, 'delivered'], [3, 'confirmed'], [3, 'delivered'],
        [4, 'shipped'], [4, 'cancelled'], [5, 'delivered'], [6, 'delivered'], [6, 'delivered'],
        [7, 'delivered'], [8, 'cancelled'], [8, 'delivered'], [9, 'delivered'], [10, 'delivered'],
        [11, 'delivered'], [11, 'delivered'], [12, 'delivered'], [13, 'delivered'],
    ];

    public function admin(): User
    {
        $admin = User::firstOrNew(['email' => self::ADMIN_EMAIL]);

        if (! $admin->exists) {
            // Nobody logs in with this password: the demo hands out short-lived tokens.
            $admin->fill(['name' => 'Demo Admin', 'password' => Str::random(40)]);
        }

        $admin->forceFill(['is_admin' => true, 'is_demo' => true, 'email_verified_at' => $admin->email_verified_at ?? now()])->save();

        return $admin;
    }

    /** Rebuild the sample orders unless they were already built today. */
    public function refreshIfStale(): void
    {
        $latest = Order::visibleTo($this->admin())->max('created_at');

        if ($latest && Carbon::parse($latest)->isToday()) {
            return;
        }

        // Two visitors opening the demo at once must not both rebuild it.
        Cache::lock('demo-store-refresh', 60)->get(fn () => $this->rebuild());
    }

    public function rebuild(): void
    {
        $products = Product::where('is_active', true)->orderBy('id')->get();

        if ($products->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($products) {
            $customers = collect(self::CUSTOMERS)->map(fn ($c, $i) => $this->customer($i, ...$c));

            $old = Order::withTrashed()->whereIn('user_id', $customers->pluck('user.id'));
            $oldIds = $old->pluck('id');
            DB::table('order_items')->whereIn('order_id', $oldIds)->delete();
            DB::table('payments')->whereIn('order_id', $oldIds)->delete();
            DB::table('shipments')->whereIn('order_id', $oldIds)->delete();
            $old->forceDelete();

            foreach (self::ORDERS as $n => [$daysAgo, $status]) {
                $this->order($n, $daysAgo, $status, $customers[$n % $customers->count()], $products);
            }
        });
    }

    private function customer(int $i, string $name, string $city, string $street): array
    {
        $user = User::firstOrNew(['email' => 'demo-customer-'.($i + 1).'@nexus-store.demo']);
        if (! $user->exists) {
            $user->fill(['name' => $name, 'password' => Str::random(40)]);
        }
        $user->forceFill(['is_demo' => true, 'phone' => sprintf('0300%07d', 1000001 + $i * 1111), 'email_verified_at' => $user->email_verified_at ?? now()])->save();

        $address = Address::firstOrCreate(
            ['user_id' => $user->id, 'label' => 'Home'],
            ['full_name' => $name, 'phone' => $user->phone, 'address_line_1' => $street, 'city' => $city, 'country' => 'Pakistan', 'is_default' => true],
        );

        return ['user' => $user, 'address' => $address];
    }

    private function order(int $n, int $daysAgo, string $status, array $customer, $products): void
    {
        // Spread the items over the catalog in a fixed pattern, so every rebuild looks the same.
        $lines = collect(range(0, $n % 3))->map(function ($k) use ($n, $products) {
            $product = $products[($n * 7 + $k * 5) % $products->count()];

            return [$product, 1 + ($n + $k) % 2, (float) $product->effectivePrice()];
        });

        $subtotal = round($lines->sum(fn ($l) => $l[1] * $l[2]), 2);
        $shipping = $subtotal >= config('shop.free_shipping_threshold') ? 0 : config('shop.shipping_cost');
        $placedAt = now()->subDays($daysAgo)->setTime(10 + ($n * 3) % 11, ($n * 17) % 60);
        if ($placedAt->isFuture()) {
            $placedAt = now()->subMinutes(10 + $n * 7);
        }

        $order = new Order;
        $order->forceFill([
            'order_number' => Order::generateNumber(),
            'user_id' => $customer['user']->id,
            'address_id' => $customer['address']->id,
            'customer_name' => $customer['user']->name,
            'customer_email' => $customer['user']->email,
            'customer_phone' => $customer['user']->phone,
            'shipping_address' => $customer['address']->oneLine(),
            'subtotal' => $subtotal,
            'discount' => 0,
            'shipping_charges' => $shipping,
            'total' => round($subtotal + $shipping, 2),
            'status' => $status,
            'payment_status' => $status === 'delivered' ? 'paid' : 'pending',
            'payment_method' => 'cod',
            'confirmed_at' => in_array($status, ['confirmed', 'shipped', 'delivered']) ? $this->past($placedAt->copy()->addHours(2)) : null,
            'shipped_at' => in_array($status, ['shipped', 'delivered']) ? $this->past($placedAt->copy()->addDay()) : null,
            'delivered_at' => $status === 'delivered' ? $this->past($placedAt->copy()->addDays(3)) : null,
            'cancelled_at' => $status === 'cancelled' ? $this->past($placedAt->copy()->addHours(5)) : null,
            'created_at' => $placedAt,
            'updated_at' => $placedAt,
        ])->save();

        foreach ($lines as [$product, $qty, $price]) {
            $order->items()->create([
                'product_id' => $product->id,
                'product_name' => $product->name,
                'product_sku' => $product->sku,
                'quantity' => $qty,
                'price' => $price,
                'subtotal' => round($qty * $price, 2),
            ]);
        }
    }

    /** A step that would land in the future happened just now instead. */
    private function past(Carbon $at): Carbon
    {
        return $at->isFuture() ? now() : $at;
    }
}
