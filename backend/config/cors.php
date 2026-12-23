<?php

/*
| Only the NEXUS storefront may call the API from a browser. Sign-in uses
| bearer tokens, not cookies, so credentials are never shared cross-site.
| CORS_ALLOWED_ORIGINS (comma separated) adds more, e.g. a custom domain.
*/

$origins = array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))));
$origins[] = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
$origins[] = 'https://nexus-store-mu.vercel.app';

if (env('APP_ENV') !== 'production') {
    array_push($origins, 'http://localhost:5173', 'http://127.0.0.1:5173');
}

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => array_values(array_unique($origins)),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'X-Requested-With'],
    'exposed_headers' => ['Content-Disposition'],
    'max_age' => 3600,
    'supports_credentials' => false,
];
