<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:32px 12px;">
    <tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
            <tr><td style="background:#0A0A0A;padding:24px 32px;color:#ffffff;font-size:22px;font-weight:bold;">NEXUS<span style="color:#0066FF;">.</span></td></tr>
            <tr><td style="padding:32px;">
                <h1 style="margin:0 0 8px;font-size:20px;">Thanks for your order, {{ $order->customer_name }}!</h1>
                <p style="margin:0 0 24px;color:#555;line-height:1.5;">
                    We've received order <strong>{{ $order->order_number }}</strong>. You'll pay
                    <strong>Rs. {{ number_format($order->total) }}</strong> in cash when it arrives.
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
                    @foreach ($order->items as $item)
                        <tr>
                            <td style="padding:8px 0;border-bottom:1px solid #eee;">{{ $item->product_name }} &times; {{ $item->quantity }}</td>
                            <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">Rs. {{ number_format($item->subtotal) }}</td>
                        </tr>
                    @endforeach
                    @if ((float) $order->discount > 0)
                        <tr><td style="padding:6px 0;color:#555;">Discount</td><td style="padding:6px 0;text-align:right;color:#555;">- Rs. {{ number_format($order->discount) }}</td></tr>
                    @endif
                    <tr><td style="padding:6px 0;color:#555;">Shipping</td><td style="padding:6px 0;text-align:right;color:#555;">{{ (float) $order->shipping_charges > 0 ? 'Rs. '.number_format($order->shipping_charges) : 'Free' }}</td></tr>
                    <tr><td style="padding:10px 0;font-weight:bold;font-size:16px;">Total</td><td style="padding:10px 0;text-align:right;font-weight:bold;font-size:16px;">Rs. {{ number_format($order->total) }}</td></tr>
                </table>

                <p style="margin:24px 0 8px;font-size:13px;color:#888;text-transform:uppercase;letter-spacing:1px;">Delivering to</p>
                <p style="margin:0 0 28px;line-height:1.5;">{{ $order->shipping_address }}<br>{{ $order->customer_phone }}</p>

                <a href="{{ $url }}" style="display:inline-block;background:#0066FF;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold;">Track your order</a>
            </td></tr>
            <tr><td style="padding:20px 32px;background:#fafafa;color:#888;font-size:12px;">Questions? Reply to this email or message us on WhatsApp with your order number.</td></tr>
        </table>
    </td></tr>
</table>
</body>
</html>
