<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        Coupon::updateOrCreate(['code' => 'WELCOME10'], [
            'type' => 'percentage', 'value' => 10, 'min_order_amount' => 1000,
            'max_discount' => 1000, 'is_active' => true,
        ]);

        Coupon::updateOrCreate(['code' => 'FLAT500'], [
            'type' => 'fixed', 'value' => 500, 'min_order_amount' => 3000, 'is_active' => true,
        ]);
    }
}
