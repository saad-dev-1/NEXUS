<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Order extends Model
{
    use SoftDeletes;

    public const CANCELLABLE = ['pending', 'confirmed'];

    protected $fillable = [
        'order_number', 'user_id', 'address_id', 'coupon_id', 'customer_name', 'customer_email',
        'customer_phone', 'shipping_address', 'subtotal', 'discount', 'shipping_charges', 'total',
        'status', 'payment_status', 'payment_method', 'notes', 'confirmed_at', 'shipped_at',
        'delivered_at', 'cancelled_at',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'discount' => 'decimal:2',
        'shipping_charges' => 'decimal:2',
        'total' => 'decimal:2',
        'confirmed_at' => 'datetime',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public static function generateNumber(): string
    {
        do {
            $number = 'ORD-'.strtoupper(Str::random(8));
        } while (static::withTrashed()->where('order_number', $number)->exists());

        return $number;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Orders an admin may see. The demo admin sees only the sample orders, never the
     * names, phones and addresses that real visitors typed at checkout.
     */
    public function scopeVisibleTo(Builder $query, User $admin): Builder
    {
        return $admin->is_demo
            ? $query->whereHas('user', fn ($u) => $u->where('is_demo', true))
            : $query;
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class)->latestOfMany();
    }

    public function shipment(): HasOne
    {
        return $this->hasOne(Shipment::class)->latestOfMany();
    }

    public function isCancellable(): bool
    {
        return in_array($this->status, self::CANCELLABLE, true);
    }

    /** Puts the items back in stock and frees the coupon use. Call inside a transaction. */
    public function releaseStockAndCoupon(): void
    {
        foreach ($this->items()->with('product')->get() as $item) {
            if ($item->product?->manage_stock) {
                $item->product->increment('stock_quantity', $item->quantity);
            }
        }

        if ($this->coupon_id) {
            Coupon::whereKey($this->coupon_id)->where('used_count', '>', 0)->decrement('used_count');
        }
    }
}
