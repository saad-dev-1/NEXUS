<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** An uploaded image kept in the database, for hosts with no lasting disk. */
class StoredImage extends Model
{
    protected $fillable = ['path', 'mime', 'data'];

    protected $hidden = ['data'];
}
