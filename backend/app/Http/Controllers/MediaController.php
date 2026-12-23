<?php

namespace App\Http\Controllers;

use App\Models\StoredImage;
use Symfony\Component\HttpFoundation\Response;

/** Serves product photos kept in the database (see config shop.image_store). */
class MediaController extends Controller
{
    public function show(string $path): Response
    {
        $image = StoredImage::where('path', 'media/'.$path)->first();
        abort_unless($image, 404);

        return response(base64_decode($image->data), 200, [
            'Content-Type' => $image->mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'Content-Security-Policy' => "default-src 'none'",
        ]);
    }
}
