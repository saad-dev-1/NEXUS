<?php

namespace Tests\Unit;

use App\Models\Coupon;
use Tests\TestCase;

class CouponTest extends TestCase
{
    private function coupon(array $attributes): Coupon
    {
        return new Coupon(array_merge(['code' => 'TEST', 'is_active' => true, 'used_count' => 0], $attributes));
    }

    public function test_percentage_discount_is_capped_by_max_discount(): void
    {
        $coupon = $this->coupon(['type' => 'percentage', 'value' => 10, 'max_discount' => 1000]);

        $this->assertSame(500.0, $coupon->discountFor(5000));
        $this->assertSame(1000.0, $coupon->discountFor(50000));
    }

    public function test_fixed_discount_never_exceeds_the_subtotal(): void
    {
        $coupon = $this->coupon(['type' => 'fixed', 'value' => 500]);

        $this->assertSame(500.0, $coupon->discountFor(3000));
        $this->assertSame(300.0, $coupon->discountFor(300));
    }

    public function test_reports_why_a_coupon_cannot_be_used(): void
    {
        $this->assertNull($this->coupon(['type' => 'fixed', 'value' => 500, 'min_order_amount' => 3000])->problemFor(3000));
        $this->assertNotNull($this->coupon(['type' => 'fixed', 'value' => 500, 'min_order_amount' => 3000])->problemFor(2999));
        $this->assertNotNull($this->coupon(['type' => 'fixed', 'value' => 500, 'is_active' => false])->problemFor(5000));
        $this->assertNotNull($this->coupon(['type' => 'fixed', 'value' => 500, 'expires_at' => now()->subDay()])->problemFor(5000));
        $this->assertNotNull($this->coupon(['type' => 'fixed', 'value' => 500, 'usage_limit' => 5, 'used_count' => 5])->problemFor(5000));
    }
}
