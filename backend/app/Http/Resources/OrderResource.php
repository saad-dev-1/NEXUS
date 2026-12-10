<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'payment_method' => $this->payment_method,
            'customer_name' => $this->customer_name,
            'customer_email' => $this->customer_email,
            'customer_phone' => $this->customer_phone,
            'shipping_address' => $this->shipping_address,
            'notes' => $this->notes,
            'subtotal' => (float) $this->subtotal,
            'discount' => (float) $this->discount,
            'shipping_charges' => (float) $this->shipping_charges,
            'total' => (float) $this->total,
            'coupon_code' => $this->whenLoaded('coupon', fn () => $this->coupon?->code),
            'can_cancel' => $this->isCancellable(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'product_sku' => $item->product_sku,
                'product_slug' => $item->product?->slug,
                'quantity' => $item->quantity,
                'price' => (float) $item->price,
                'subtotal' => (float) $item->subtotal,
            ])),
            'payment' => $this->whenLoaded('payment', fn () => $this->payment ? [
                'gateway' => $this->payment->gateway,
                'status' => $this->payment->status,
                'transaction_id' => $this->payment->transaction_id,
                'paid_at' => $this->payment->paid_at,
            ] : null),
            'shipment' => $this->whenLoaded('shipment', fn () => $this->shipment ? [
                'courier' => $this->shipment->courier,
                'tracking_number' => $this->shipment->tracking_number,
                'status' => $this->shipment->status,
                'shipped_at' => $this->shipment->shipped_at,
                'delivered_at' => $this->shipment->delivered_at,
            ] : null),
            'confirmed_at' => $this->confirmed_at,
            'shipped_at' => $this->shipped_at,
            'delivered_at' => $this->delivered_at,
            'cancelled_at' => $this->cancelled_at,
            'created_at' => $this->created_at,
        ];
    }
}
