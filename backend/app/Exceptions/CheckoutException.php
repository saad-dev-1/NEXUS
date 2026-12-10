<?php

namespace App\Exceptions;

use RuntimeException;

/** A checkout problem the customer can fix (empty cart, sold out, bad coupon). */
class CheckoutException extends RuntimeException {}
