<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ReviewResource;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public, read-only storefront data: categories, products, reviews. */
class CatalogController extends Controller
{
    public function categories(): JsonResponse
    {
        $categories = Category::active()
            ->withCount(['products' => fn ($q) => $q->active()])
            ->orderBy('sort_order')
            ->get();

        return $this->ok(CategoryResource::collection($categories));
    }

    public function category(string $slug): JsonResponse
    {
        $category = Category::active()
            ->withCount(['products' => fn ($q) => $q->active()])
            ->where('slug', $slug)
            ->firstOrFail();

        return $this->ok(new CategoryResource($category));
    }

    /**
     * GET /products?category=slug&search=text&featured=1&per_page=12
     *   &sort=latest|price_asc|price_desc|name_asc|rating|newest
     */
    public function products(Request $request): JsonResponse
    {
        $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $query = Product::active()
            ->withRatings()
            ->with(['category', 'images', 'primaryImage']);

        if ($slug = $request->query('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $slug));
        }

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhereHas('category', fn ($c) => $c->where('name', 'like', "%{$search}%"));
            });
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        // What the customer actually pays: the sale price when it is lower.
        $price = 'CASE WHEN sale_price IS NOT NULL AND sale_price < price THEN sale_price ELSE price END';

        match ($request->query('sort', 'latest')) {
            'price_asc' => $query->orderByRaw("{$price} asc"),
            'price_desc' => $query->orderByRaw("{$price} desc"),
            'name_asc' => $query->orderBy('name'),
            'rating' => $query->orderByDesc('average_rating')->orderByDesc('approved_reviews_count'),
            'newest' => $query->latest('id'),
            default => $query->orderByDesc('is_featured')->orderBy('sort_order')->orderByDesc('id'),
        };

        $page = $query->paginate((int) $request->query('per_page', 12))->withQueryString();

        return $this->ok([
            'data' => ProductResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function product(string $slug): JsonResponse
    {
        $product = Product::active()
            ->withRatings()
            ->with(['category', 'images', 'primaryImage'])
            ->where('slug', $slug)
            ->firstOrFail();

        return $this->ok(new ProductResource($product));
    }

    public function reviews(string $slug): JsonResponse
    {
        $product = Product::active()->where('slug', $slug)->firstOrFail();

        $reviews = $product->approvedReviews()->with('user:id,name')->latest()->limit(100)->get();

        return $this->ok(ReviewResource::collection($reviews));
    }
}
