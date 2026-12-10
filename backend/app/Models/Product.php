<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'category_id', 'name', 'slug', 'short_description', 'description', 'price', 'sale_price',
        'sku', 'stock_quantity', 'manage_stock', 'is_active', 'is_featured', 'sort_order', 'weight',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'sale_price' => 'decimal:2',
        'stock_quantity' => 'integer',
        'manage_stock' => 'boolean',
        'is_active' => 'boolean',
        'is_featured' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderByDesc('is_primary')->orderBy('sort_order');
    }

    public function primaryImage(): HasOne
    {
        return $this->hasOne(ProductImage::class)->where('is_primary', true);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function approvedReviews(): HasMany
    {
        return $this->reviews()->where('is_approved', true);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /** Adds average_rating and approved_reviews_count columns. */
    public function scopeWithRatings(Builder $query): Builder
    {
        return $query
            ->withAvg(['reviews as average_rating' => fn ($q) => $q->where('is_approved', true)], 'rating')
            ->withCount(['reviews as approved_reviews_count' => fn ($q) => $q->where('is_approved', true)]);
    }

    /** The price a customer pays right now (sale price when it is lower). */
    public function effectivePrice(): float
    {
        $sale = $this->sale_price !== null ? (float) $this->sale_price : null;

        return $sale !== null && $sale < (float) $this->price ? $sale : (float) $this->price;
    }

    public function isInStock(): bool
    {
        return ! $this->manage_stock || $this->stock_quantity > 0;
    }

    /** Most a single customer can have in the cart. */
    public function maxPurchasable(): int
    {
        $limit = (int) config('shop.max_quantity_per_item', 10);

        return $this->manage_stock ? min($limit, max(0, $this->stock_quantity)) : $limit;
    }
}
