<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice {{ $order->order_number }}</title>
<style>
    * { margin: 0; padding: 0; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1a1a1a; padding: 36px 40px; }
    .top { width: 100%; margin-bottom: 28px; }
    .brand { font-size: 26px; font-weight: bold; letter-spacing: -0.5px; }
    .brand span { color: #0066FF; }
    .muted { color: #6b6b6b; }
    .right { text-align: right; }
    h2 { font-size: 18px; margin-bottom: 4px; }
    .pill { display: inline-block; padding: 3px 10px; border-radius: 10px; background: #eef4ff; color: #0066FF; font-size: 10px; font-weight: bold; text-transform: uppercase; }
    .boxes { width: 100%; margin-bottom: 24px; }
    .boxes td { width: 50%; vertical-align: top; padding: 14px; background: #f6f7f9; border-radius: 6px; }
    .label { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #8a8a8a; margin-bottom: 6px; }
    table.items { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    table.items th { text-align: left; font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #8a8a8a; border-bottom: 2px solid #1a1a1a; padding: 8px 6px; }
    table.items td { padding: 10px 6px; border-bottom: 1px solid #e6e6e6; }
    .num { text-align: right; }
    .totals { width: 260px; margin-left: auto; }
    .totals td { padding: 5px 6px; }
    .grand td { border-top: 2px solid #1a1a1a; font-size: 14px; font-weight: bold; padding-top: 10px; }
    .footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #e6e6e6; text-align: center; color: #8a8a8a; font-size: 10px; }
</style>
</head>
<body>
    <table class="top">
        <tr>
            <td>
                <div class="brand">NEXUS<span>.</span></div>
                <div class="muted">Premium Tech Accessories &middot; Pakistan</div>
            </td>
            <td class="right">
                <h2>Invoice</h2>
                <div class="muted">{{ $order->order_number }}</div>
                <div class="muted">{{ $order->created_at->timezone('Asia/Karachi')->format('d M Y, h:i A') }}</div>
            </td>
        </tr>
    </table>

    <table class="boxes" cellspacing="10">
        <tr>
            <td>
                <div class="label">Deliver to</div>
                <strong>{{ $order->customer_name }}</strong><br>
                {{ $order->customer_phone }}<br>
                {{ $order->shipping_address }}
            </td>
            <td>
                <div class="label">Order</div>
                Status: <span class="pill">{{ $order->status }}</span><br><br>
                Payment: {{ strtoupper($order->payment_method ?? 'cod') }} ({{ $order->payment_status }})<br>
                Email: {{ $order->customer_email }}
            </td>
        </tr>
    </table>

    <table class="items">
        <thead>
            <tr>
                <th>Item</th>
                <th>SKU</th>
                <th class="num">Qty</th>
                <th class="num">Price</th>
                <th class="num">Total</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($order->items as $item)
                <tr>
                    <td>{{ $item->product_name }}</td>
                    <td class="muted">{{ $item->product_sku ?? '-' }}</td>
                    <td class="num">{{ $item->quantity }}</td>
                    <td class="num">Rs. {{ number_format($item->price) }}</td>
                    <td class="num">Rs. {{ number_format($item->subtotal) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals">
        <tr><td>Subtotal</td><td class="num">Rs. {{ number_format($order->subtotal) }}</td></tr>
        @if ((float) $order->discount > 0)
            <tr><td>Discount{{ $order->coupon ? ' ('.$order->coupon->code.')' : '' }}</td><td class="num">- Rs. {{ number_format($order->discount) }}</td></tr>
        @endif
        <tr><td>Shipping</td><td class="num">{{ (float) $order->shipping_charges > 0 ? 'Rs. '.number_format($order->shipping_charges) : 'Free' }}</td></tr>
        <tr class="grand"><td>Total</td><td class="num">Rs. {{ number_format($order->total) }}</td></tr>
    </table>

    <div class="footer">
        Thank you for shopping with NEXUS. Questions? Message us on WhatsApp with your order number.
    </div>
</body>
</html>
