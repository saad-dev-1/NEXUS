<?php

// Store rules in one place. The frontend's siteConfig.js mirrors the shipping values.
return [
    'currency' => 'PKR',

    // Orders at or above this subtotal ship free; below it pay shipping_cost.
    'free_shipping_threshold' => (float) env('SHOP_FREE_SHIPPING_THRESHOLD', 2999),
    'shipping_cost' => (float) env('SHOP_SHIPPING_COST', 199),

    'max_quantity_per_item' => 10,

    // Only Cash on Delivery is live. Add 'jazzcash' / 'stripe' here once a gateway is connected.
    'payment_methods' => array_filter(explode(',', env('SHOP_PAYMENT_METHODS', 'cod'))),

    // Publish reviews immediately (true) or wait for an admin (false).
    'auto_approve_reviews' => (bool) env('SHOP_AUTO_APPROVE_REVIEWS', true),

    // Offer the one-click, read-only admin demo (POST /demo/admin).
    'demo_enabled' => (bool) env('DEMO_ENABLED', false),

    // Vercel has no release step: run new migrations on the first request after a deploy.
    'auto_migrate' => (bool) env('AUTO_MIGRATE', (bool) getenv('VERCEL')),

    // New customers confirm their email with a 6-digit code before ordering.
    // On by default only when real email is set up (MAIL_MAILER not log/array);
    // EMAIL_VERIFICATION=false turns it off, e.g. if email sending breaks.
    'email_verification' => (bool) env('EMAIL_VERIFICATION', ! in_array(env('MAIL_MAILER', 'log'), ['log', 'array'], true)),

    // Where uploaded product photos go: "public" (public/images/products) or
    // "database" (hosts with no lasting disk, such as Vercel).
    'image_store' => env('IMAGE_STORE', getenv('VERCEL') ? 'database' : 'public'),
];
