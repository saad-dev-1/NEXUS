<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'is_admin' => (bool) $this->is_admin,
            'is_demo' => (bool) $this->is_demo,
            'email_verified' => ! config('shop.email_verification') || $this->email_verified_at !== null,
            'created_at' => $this->created_at,
        ];
    }
}
