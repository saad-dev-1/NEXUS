<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $items = $this->items->filter(fn ($item) => $item->product);

        return [
            'id' => $this->id,
            'items' => $items->map(fn ($item) => [
                'id' => $item->id,
                'quantity' => $item->quantity,
                'price' => $item->product->effectivePrice(),
                'subtotal' => round($item->product->effectivePrice() * $item->quantity, 2),
                'product' => new ProductResource($item->product),
            ])->values(),
            'items_count' => $items->sum('quantity'),
            'subtotal' => round($items->sum(fn ($i) => $i->product->effectivePrice() * $i->quantity), 2),
        ];
    }
}
