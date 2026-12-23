<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\StoredImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::with(['category', 'images', 'primaryImage'])
            ->withRatings()
            ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($q) => $q->whereLike('name', "%{$s}%")->orWhereLike('sku', "%{$s}%")))
            ->when($request->query('category'), fn ($q, $c) => $q->whereHas('category', fn ($q) => $q->where('slug', $c)))
            ->orderBy('sort_order')->orderByDesc('id')
            ->paginate(min((int) $request->query('per_page', 20), 100));

        return $this->ok([
            'data' => ProductResource::collection($products->items()),
            'meta' => ['current_page' => $products->currentPage(), 'last_page' => $products->lastPage(), 'total' => $products->total()],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] = $this->uniqueSlug($data['name']);
        $product = Product::create($data);
        $this->storeImage($request, $product);

        return $this->ok(new ProductResource($this->fresh($product)), 'Product created', 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $product->update($this->validated($request, $product));
        $this->storeImage($request, $product);

        return $this->ok(new ProductResource($this->fresh($product)), 'Product updated');
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete(); // soft delete: past orders keep their product

        return $this->ok(null, 'Product deleted');
    }

    private function validated(Request $request, ?Product $product = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'sku' => ['nullable', 'string', 'max:64', Rule::unique('products', 'sku')->ignore($product?->id)],
            'short_description' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:5000'],
            'price' => ['required', 'numeric', 'min:1', 'max:10000000'],
            'sale_price' => ['nullable', 'numeric', 'min:1', 'lt:price'],
            'stock_quantity' => ['required', 'integer', 'min:0', 'max:100000'],
            'is_active' => ['boolean'],
            'is_featured' => ['boolean'],
            // Database-kept photos stay under 3 MB so they fit in one Vercel response.
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.(config('shop.image_store') === 'database' ? 3072 : 4096)],
        ], ['sale_price.lt' => 'The sale price must be lower than the price.']);

        unset($data['image']);

        // Missing fields mean "off" or "none", so an edit can clear them.
        return array_merge($data, [
            'sale_price' => $data['sale_price'] ?? null,
            'is_active' => $request->boolean('is_active', true),
            'is_featured' => $request->boolean('is_featured'),
            'manage_stock' => true,
        ]);
    }

    private function storeImage(Request $request, Product $product): void
    {
        if (! $request->hasFile('image')) {
            return;
        }

        $file = $request->file('image');
        $name = $product->slug.'-'.Str::lower(Str::random(6)).'.'.$file->extension();

        if (config('shop.image_store') === 'database') {
            // Vercel keeps no files, so the photo lives in the database.
            StoredImage::create(['path' => 'media/products/'.$name, 'mime' => $file->getMimeType(), 'data' => base64_encode($file->get())]);
            $path = '/api/v1/media/products/'.$name;
        } else {
            $file->move(public_path('images/products'), $name);
            $path = '/images/products/'.$name;
        }

        $product->images()->update(['is_primary' => false]);
        $product->images()->create([
            'image_path' => $path,
            'alt_text' => $product->name,
            'is_primary' => true,
            'sort_order' => -1,
        ]);
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'product';
        $slug = $base;
        for ($i = 2; Product::withTrashed()->where('slug', $slug)->exists(); $i++) {
            $slug = "{$base}-{$i}";
        }

        return $slug;
    }

    private function fresh(Product $product): Product
    {
        return Product::withRatings()->with(['category', 'images', 'primaryImage'])->find($product->id);
    }
}
