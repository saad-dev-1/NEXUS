<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds the NEXUS catalog: 6 categories and 20 products.
 * Safe to re-run: rows are matched by slug, so ids and orders stay intact.
 */
class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $categories = $this->seedCategories();
            foreach ($this->products() as $i => $data) {
                $this->seedProduct($data, $categories, $i + 1);
            }
        });
    }

    private function seedCategories(): array
    {
        $rows = [
            ['audio', 'Audio', 'Headphones, earbuds and speakers tuned for deep, clean sound.', 'products/soundpro-wireless-headphones-1.jpg'],
            ['power', 'Power', 'Fast chargers, power banks and cables that keep you going.', 'products/voltmax-20000mah-power-bank-1.jpg'],
            ['protection', 'Protection', 'Cases that guard your phone without hiding its design.', 'categories/category-protection.jpg'],
            ['smart-home', 'Smart Home', 'Lighting and gadgets that make any room feel premium.', 'categories/category-smart-home.jpg'],
            ['wearables', 'Wearables', 'Smartwatches and trackers for health, fitness and focus.', 'products/pulse-smartwatch-1.jpg'],
            ['desk-setup', 'Desk Setup', 'Keyboards, mice and cables for a clean, fast workspace.', 'categories/category-desk-setup.jpg'],
        ];

        $map = [];
        foreach ($rows as $order => [$slug, $name, $description, $image]) {
            $category = Category::withTrashed()->updateOrCreate(['slug' => $slug], [
                'name' => $name,
                'description' => $description,
                'image' => '/images/'.$image,
                'is_active' => true,
                'sort_order' => $order + 1,
            ]);
            if ($category->trashed()) {
                $category->restore();
            }
            $map[$slug] = $category->id;
        }

        return $map;
    }

    private function seedProduct(array $p, array $categories, int $order): void
    {
        $product = Product::withTrashed()->updateOrCreate(['slug' => $p['slug']], [
            'category_id' => $categories[$p['category']],
            'name' => $p['name'],
            'short_description' => $p['short'],
            'description' => $p['description'],
            'price' => $p['price'],
            'sale_price' => $p['sale'] ?? null,
            'sku' => $p['sku'],
            'stock_quantity' => $p['stock'],
            'manage_stock' => true,
            'is_active' => true,
            'is_featured' => $p['featured'] ?? false,
            'sort_order' => $order,
            'weight' => $p['weight'] ?? null,
        ]);

        if ($product->trashed()) {
            $product->restore();
        }

        $product->images()->delete();
        $files = glob(public_path("images/products/{$p['slug']}-*.*")) ?: [];
        sort($files);
        foreach (array_values($files) as $n => $file) {
            ProductImage::create([
                'product_id' => $product->id,
                'image_path' => '/images/products/'.basename($file),
                'alt_text' => $p['name'].($n ? ' - view '.($n + 1) : ''),
                'is_primary' => $n === 0,
                'sort_order' => $n,
            ]);
        }
    }

    private function products(): array
    {
        return [
            // Audio
            [
                'slug' => 'soundpro-wireless-headphones', 'category' => 'audio', 'sku' => 'NEX-AUD-001',
                'name' => 'SoundPro Wireless Headphones', 'price' => 14999, 'sale' => 12499, 'stock' => 25, 'featured' => true, 'weight' => 0.28,
                'short' => 'Over-ear ANC headphones with 40-hour battery and plush memory-foam cushions.',
                'description' => "Block out the city and hear every detail. SoundPro pairs hybrid active noise cancellation with 40mm drivers for rich bass and crisp vocals.\n\n- Hybrid ANC with transparency mode\n- 40 hours playback, 10 min charge = 5 hours\n- Bluetooth 5.3 multipoint: phone and laptop at once\n- Foldable design with travel case",
            ],
            [
                'slug' => 'airbeat-pro-earbuds', 'category' => 'audio', 'sku' => 'NEX-AUD-002',
                'name' => 'AirBeat Pro Earbuds', 'price' => 7999, 'sale' => 5999, 'stock' => 40, 'featured' => true, 'weight' => 0.06,
                'short' => 'True wireless earbuds with ANC, touch controls and a pocket-size charging case.',
                'description' => "Small enough to forget, powerful enough to notice. AirBeat Pro delivers punchy sound and clear calls in a feather-light fit.\n\n- Active noise cancellation\n- 30 hours total with the case\n- IPX5 sweat and splash resistant\n- Quad-mic ENC for clear calls",
            ],
            [
                'slug' => 'bassbox-go-speaker', 'category' => 'audio', 'sku' => 'NEX-AUD-003',
                'name' => 'BassBox Go Speaker', 'price' => 9499, 'sale' => null, 'stock' => 18, 'weight' => 0.55,
                'short' => 'Portable 20W Bluetooth speaker with deep bass and 15-hour playtime.',
                'description' => "Take the party anywhere. BassBox Go packs a passive bass radiator into a rugged, rain-ready body.\n\n- 20W stereo output\n- 15 hours playtime\n- IPX7 waterproof\n- Pair two for true stereo",
            ],
            [
                'slug' => 'strikex-gaming-headset', 'category' => 'audio', 'sku' => 'NEX-AUD-004',
                'name' => 'StrikeX Gaming Headset', 'price' => 11999, 'sale' => 9999, 'stock' => 15, 'weight' => 0.32,
                'short' => '7.1 surround gaming headset with detachable noise-cancelling mic and RGB.',
                'description' => "Hear footsteps before they see you. StrikeX gives you positional 7.1 audio and a mic your squad will thank you for.\n\n- Virtual 7.1 surround sound\n- Detachable noise-cancelling mic\n- Works with PC, PS5, Xbox and mobile\n- Breathable cushions for long sessions",
            ],
            // Power
            [
                'slug' => 'voltmax-20000mah-power-bank', 'category' => 'power', 'sku' => 'NEX-PWR-001',
                'name' => 'VoltMax 20000mAh Power Bank', 'price' => 8499, 'sale' => 6499, 'stock' => 30, 'featured' => true, 'weight' => 0.38,
                'short' => '20000mAh power bank with 22.5W fast charging and a digital battery display.',
                'description' => "Load-shedding? Long trip? VoltMax keeps your phone alive for days.\n\n- 20000mAh, charges most phones 4-5 times\n- 22.5W fast charging, USB-C PD in and out\n- Charge 3 devices at once\n- Digital display shows exact battery left",
            ],
            [
                'slug' => 'novacharge-30w-charger', 'category' => 'power', 'sku' => 'NEX-PWR-002',
                'name' => 'NovaCharge 30W GaN Charger', 'price' => 4499, 'sale' => 3499, 'stock' => 50, 'weight' => 0.07,
                'short' => 'Compact 30W GaN USB-C charger that powers phones, tablets and small laptops.',
                'description' => "Half the size of a regular charger, twice as fast. GaN technology keeps NovaCharge cool and compact.\n\n- 30W USB-C Power Delivery\n- Charges an iPhone to 50% in about 30 minutes\n- Over-heat and surge protection\n- Travel-friendly size",
            ],
            [
                'slug' => 'airpad-wireless-charger', 'category' => 'power', 'sku' => 'NEX-PWR-003',
                'name' => 'AirPad 15W Wireless Charger', 'price' => 3999, 'sale' => null, 'stock' => 35, 'weight' => 0.12,
                'short' => 'Slim 15W Qi wireless charging pad with a soft LED ring and anti-slip base.',
                'description' => "Drop your phone, it charges. No cables to find in the dark.\n\n- 15W fast wireless charging\n- Works through cases up to 5mm\n- Foreign object detection\n- Soft LED that won't disturb your sleep",
            ],
            [
                'slug' => 'flexcharge-usb-c-cable', 'category' => 'power', 'sku' => 'NEX-PWR-004',
                'name' => 'FlexCharge USB-C Cable (2m)', 'price' => 1499, 'sale' => 1199, 'stock' => 80, 'weight' => 0.05,
                'short' => 'Braided 2m USB-C to USB-C cable rated for 100W charging and 30,000 bends.',
                'description' => "The last cable you will buy for a while. Nylon braiding and reinforced joints survive daily abuse.\n\n- 100W PD fast charging\n- 480Mbps data transfer\n- Tested for 30,000+ bends\n- 2 metres: reaches from the socket to the bed",
            ],
            // Protection
            [
                'slug' => 'armorflex-phone-case', 'category' => 'protection', 'sku' => 'NEX-PRO-001',
                'name' => 'ArmorFlex Phone Case', 'price' => 2999, 'sale' => null, 'stock' => 60, 'featured' => true, 'weight' => 0.04,
                'short' => 'Slim shock-absorbing case with raised edges that protect screen and camera.',
                'description' => "Protection you can barely feel. ArmorFlex absorbs drops with air-cushion corners while staying pocket-slim.\n\n- 2m drop tested\n- Raised lip for screen and camera\n- Anti-yellowing clear back\n- Wireless charging compatible",
            ],
            [
                'slug' => 'nappa-leather-case', 'category' => 'protection', 'sku' => 'NEX-PRO-002',
                'name' => 'Nappa Leather Case', 'price' => 4999, 'sale' => 3999, 'stock' => 20, 'weight' => 0.05,
                'short' => 'Hand-finished genuine leather case that ages beautifully with use.',
                'description' => "Premium feel, every time you pick up your phone. Genuine leather develops a unique patina over time.\n\n- Genuine leather outer\n- Microfibre lining protects the finish\n- Metal buttons with a satisfying click\n- MagSafe compatible",
            ],
            [
                'slug' => 'silktouch-silicone-case', 'category' => 'protection', 'sku' => 'NEX-PRO-003',
                'name' => 'SilkTouch Silicone Case', 'price' => 2499, 'sale' => 1999, 'stock' => 70, 'weight' => 0.04,
                'short' => 'Soft-touch liquid silicone case with a microfibre lining, in bold colours.',
                'description' => "Silky outside, soft inside. A grippy finish that stops slips and fingerprints.\n\n- Liquid silicone, soft-touch finish\n- Microfibre lining\n- Easy to clean\n- Wireless charging compatible",
            ],
            [
                'slug' => 'titan-rugged-case', 'category' => 'protection', 'sku' => 'NEX-PRO-004',
                'name' => 'Titan Rugged Case', 'price' => 3999, 'sale' => null, 'stock' => 25, 'weight' => 0.08,
                'short' => 'Military-grade dual-layer case built for bikes, sites and adventures.',
                'description' => "For people who are hard on their phones. A polycarbonate shell over a TPU core takes the hits.\n\n- 3.5m drop tested\n- Dual-layer protection\n- Port covers keep dust out\n- Textured grip sides",
            ],
            // Smart Home
            [
                'slug' => 'smartglow-led-strip', 'category' => 'smart-home', 'sku' => 'NEX-HOM-001',
                'name' => 'SmartGlow LED Strip (5m)', 'price' => 5999, 'sale' => 4499, 'stock' => 30, 'featured' => true, 'weight' => 0.3,
                'short' => 'App-controlled 5m RGB LED strip with music sync and 16 million colours.',
                'description' => "Turn any room into a vibe. Control colours, scenes and schedules from your phone.\n\n- 16 million colours and dynamic scenes\n- Music sync with built-in mic\n- Works with Alexa and Google Assistant\n- Cut-to-fit, peel-and-stick install",
            ],
            [
                'slug' => 'haloring-ring-light', 'category' => 'smart-home', 'sku' => 'NEX-HOM-002',
                'name' => 'HaloRing 10" Ring Light', 'price' => 6499, 'sale' => 4999, 'stock' => 22, 'weight' => 0.9,
                'short' => '10-inch dimmable ring light with tripod and phone holder for content and calls.',
                'description' => "Look your best on every reel and Zoom call. Even, flattering light at the press of a button.\n\n- 3 colour modes, 10 brightness levels\n- Extendable tripod up to 1.6m\n- Bluetooth phone remote\n- USB powered",
            ],
            [
                'slug' => 'lumi-smart-bulb', 'category' => 'smart-home', 'sku' => 'NEX-HOM-003',
                'name' => 'Lumi Smart Bulb', 'price' => 2499, 'sale' => null, 'stock' => 45, 'weight' => 0.06,
                'short' => 'Wi-Fi smart bulb with warm-to-cool white and colour, no hub needed.',
                'description' => "Smart lighting without the setup headache. Screw it in, connect the app, done.\n\n- Warm to cool white plus colour\n- Schedules and sunrise wake-up\n- Voice control with Alexa and Google\n- Uses up to 80% less energy",
            ],
            // Wearables
            [
                'slug' => 'pulse-smartwatch', 'category' => 'wearables', 'sku' => 'NEX-WRB-001',
                'name' => 'Pulse Smartwatch', 'price' => 12999, 'sale' => 10999, 'stock' => 20, 'featured' => true, 'weight' => 0.05,
                'short' => 'AMOLED smartwatch with heart-rate, SpO2, calling and 7-day battery.',
                'description' => "Your health and notifications, right on your wrist. A bright AMOLED screen readable even in the sun.\n\n- 1.43\" AMOLED always-on display\n- Heart rate, SpO2 and sleep tracking\n- Bluetooth calling\n- 7-day battery, IP68",
            ],
            [
                'slug' => 'fitband-tracker', 'category' => 'wearables', 'sku' => 'NEX-WRB-002',
                'name' => 'FitBand Tracker', 'price' => 4999, 'sale' => 3999, 'stock' => 35, 'weight' => 0.03,
                'short' => 'Lightweight fitness band that tracks steps, sleep and workouts for 14 days.',
                'description' => "Simple, light and always on. FitBand tracks your day without getting in the way.\n\n- Steps, calories and sleep tracking\n- 20+ workout modes\n- 14-day battery\n- Water resistant for swims",
            ],
            // Desk Setup
            [
                'slug' => 'keyforge-mechanical-keyboard', 'category' => 'desk-setup', 'sku' => 'NEX-DSK-001',
                'name' => 'KeyForge Mechanical Keyboard', 'price' => 13999, 'sale' => 11999, 'stock' => 12, 'featured' => true, 'weight' => 0.85,
                'short' => '75% hot-swappable mechanical keyboard with RGB and wireless tri-mode.',
                'description' => "Typing that feels as good as it sounds. Swap switches without soldering and connect three ways.\n\n- 75% layout with knob\n- Hot-swappable switches\n- Bluetooth, 2.4GHz and USB-C\n- Per-key RGB",
            ],
            [
                'slug' => 'glide-wireless-mouse', 'category' => 'desk-setup', 'sku' => 'NEX-DSK-002',
                'name' => 'Glide Wireless Mouse', 'price' => 3999, 'sale' => 2999, 'stock' => 40, 'weight' => 0.08,
                'short' => 'Silent-click ergonomic wireless mouse with a rechargeable 70-day battery.',
                'description' => "Quiet clicks, smooth tracking, all-day comfort.\n\n- Silent switches\n- Up to 4000 DPI\n- USB-C rechargeable, 70 days per charge\n- Bluetooth + 2.4GHz receiver",
            ],
            [
                'slug' => 'linkpro-8k-hdmi-cable', 'category' => 'desk-setup', 'sku' => 'NEX-DSK-003',
                'name' => 'LinkPro 8K HDMI 2.1 Cable', 'price' => 2499, 'sale' => null, 'stock' => 50, 'weight' => 0.12,
                'short' => 'HDMI 2.1 cable for 8K60 / 4K120 on consoles, monitors and TVs.',
                'description' => "Get every frame your PS5 or GPU can push.\n\n- 48Gbps HDMI 2.1\n- 8K@60Hz and 4K@120Hz\n- eARC, HDR and VRR support\n- Gold-plated connectors, 2m",
            ],
        ];
    }
}
