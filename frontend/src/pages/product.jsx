import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Minus,
  Loader2,
  XCircle,
} from "lucide-react";
import { productAPI } from "../services/api";
import { adaptProduct } from "../utils/productAdapter";
import { formatPrice } from "../data/products";
import { useCart, maxQtyFor } from "../context/cartcontext";
import { siteConfig } from "../data/siteConfig";
import usePageMeta from "../hooks/usePageMeta";
import useProductSchema from "../hooks/useProductSchema";
import ProductCard from "../components/productcard";
import WishlistButton from "../components/wishlistbutton";
import ProductReviews from "../components/productreviews";
import ProductDetails from "../components/productdetails";
import RecentlyViewed, { recordProductView } from "../components/recentlyviewed";

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [buying, setBuying] = useState(false);

  // Reset state when slug changes (React 19 pattern — no setState inside effect)
  const [prevSlug, setPrevSlug] = useState(slug);
  if (slug !== prevSlug) {
    setPrevSlug(slug);
    setLoading(true);
    setError(null);
    setActiveImage(0);
    setQuantity(1);
    setImageError(false);
    setProduct(null);
    setRelated([]);
  }

  // Fetch product + related
  useEffect(() => {
    let cancelled = false;

    productAPI.show(slug)
      .then((res) => {
        if (cancelled) return;
        const adapted = adaptProduct(res.data.data);
        setProduct(adapted);
        recordProductView(adapted);

        // Related: same category
        if (adapted?.categorySlug) {
          productAPI.list({ category: adapted.categorySlug, per_page: 5 })
            .then((r) => {
              if (cancelled) return;
              const raw = r.data.data?.data || r.data.data || [];
              setRelated(
                raw
                  .map(adaptProduct)
                  .filter((p) => p.id !== adapted.id)
                  .slice(0, 4)
              );
            })
            .catch(() => {
              if (!cancelled) setRelated([]);
            });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setError("Product not found");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  usePageMeta(
    product?.name || (error ? "Product not found" : null),
    product?.shortDescription || product?.description
  );
  useProductSchema(product);

  // Loading state
  if (loading) {
    return (
      <section className="section-padding" role="status" aria-label="Loading product">
        <div className="container-custom">
          <div className="h-4 w-28 rounded bg-bg-elevated animate-pulse mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            <div className="aspect-square rounded-3xl bg-bg-elevated animate-pulse" />
            <div className="flex flex-col gap-4">
              <div className="h-3 w-24 rounded bg-bg-elevated animate-pulse" />
              <div className="h-9 w-4/5 rounded bg-bg-elevated animate-pulse" />
              <div className="h-4 w-32 rounded bg-bg-elevated animate-pulse" />
              <div className="h-8 w-40 rounded bg-bg-elevated animate-pulse mt-2" />
              <div className="h-20 w-full rounded bg-bg-elevated animate-pulse mt-2" />
              <div className="flex gap-3 mt-2">
                <div className="h-12 flex-1 rounded-full bg-bg-elevated animate-pulse" />
                <div className="h-12 flex-1 rounded-full bg-bg-elevated animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Not found state
  if (error || !product) {
    return (
      <section className="section-padding">
        <div className="container-custom text-center py-20">
          <p className="text-tiny font-semibold uppercase tracking-widest text-accent-light mb-4">
            Product Not Found
          </p>
          <h1 className="display-title mb-4">
            This product is not available
          </h1>
          <p className="text-body text-text-secondary mb-8 max-w-md mx-auto">
            This product may have been removed or the link is incorrect.
          </p>
          <Link
            to="/shop"
            className="btn-accent inline-flex items-center gap-2 group"
          >
            <ArrowLeft
              size={16}
              className="transition-transform group-hover:-translate-x-1"
            />
            Back to Shop
          </Link>
        </div>
      </section>
    );
  }

  const Icon = product.icon;
  const images = product.images || [];
  const hasImages = images.length > 0;

  const maxQty = maxQtyFor(product);
  const handleAddToCart = () => addToCart(product, quantity);
  // Wait for the cart to update before leaving, so the cart page isn't empty.
  const handleBuyNow = async () => {
    setBuying(true);
    const ok = await addToCart(product, quantity);
    setBuying(false);
    if (ok) navigate("/checkout");
  };
  const roundedRating = Math.round(product.rating);

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <>
      <section className="section-padding">
        <div className="container-custom">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-small text-text-secondary hover:text-text-primary transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            Back to Shop
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            {/* LEFT — Image Gallery */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col gap-4"
            >
              <div className="relative aspect-square rounded-3xl border border-border bg-gradient-to-br from-bg-tertiary to-bg-secondary overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
                </div>

                {hasImages && !imageError ? (
                  <motion.img
                    key={activeImage}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4 }}
                    src={images[activeImage]}
                    alt={product.name}
                    onError={() => setImageError(true)}
                    className="relative h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full items-center justify-center">
                    {Icon && (
                      <Icon size={160} className="text-accent" strokeWidth={0.9} />
                    )}
                  </div>
                )}

                {discount > 0 && (
                  <span className="absolute top-4 left-4 rounded-full bg-error text-white px-3 py-1.5 text-tiny font-bold uppercase tracking-wider">
                    -{discount}% OFF
                  </span>
                )}
              </div>

              {hasImages && images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setActiveImage(i);
                        setImageError(false);
                      }}
                      className={`relative h-20 w-20 shrink-0 rounded-2xl border overflow-hidden transition-all duration-300 ${
                        activeImage === i
                          ? "border-accent ring-2 ring-accent/30"
                          : "border-border hover:border-border-hover"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} view ${i + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>

            {/* RIGHT — Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="flex flex-col"
            >
              <p className="text-tiny uppercase tracking-widest text-text-muted mb-2">
                {product.brand}
              </p>

              <h1 className="page-title mb-4">
                {product.name}
              </h1>

              {product.reviews > 0 && product.rating > 0 ? (
                <div className="flex items-center gap-2 mb-6">
                  <div className="flex items-center gap-0.5" aria-label={`Rated ${product.rating.toFixed(1)} out of 5`}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        aria-hidden="true"
                        className={i < roundedRating ? "text-star" : "text-text-muted"}
                        fill={i < roundedRating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <span className="text-small text-text-secondary">
                    {product.rating.toFixed(1)} ({product.reviews} review{product.reviews !== 1 ? "s" : ""})
                  </span>
                </div>
              ) : (
                <p className="text-small text-text-muted mb-6">No reviews yet</p>
              )}

              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-3xl font-bold">
                  {formatPrice(product.price)}
                </span>
                {product.oldPrice && (
                  <span className="text-body text-text-muted line-through">
                    {formatPrice(product.oldPrice)}
                  </span>
                )}
              </div>

              {product.inStock ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1.5 mb-6 self-start">
                  <ShieldCheck size={14} className="text-success" aria-hidden="true" />
                  <span className="text-tiny font-semibold text-success uppercase tracking-wider">
                    {product.stockQuantity > 0 && product.stockQuantity <= 5
                      ? `Only ${product.stockQuantity} left`
                      : "In Stock"}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-error/30 bg-error/10 px-3 py-1.5 mb-6 self-start">
                  <XCircle size={14} className="text-error" aria-hidden="true" />
                  <span className="text-tiny font-semibold text-error uppercase tracking-wider">
                    Out of Stock
                  </span>
                </div>
              )}

              <p className="text-body text-text-secondary leading-relaxed mb-8">
                {product.shortDescription ||
                  product.description ||
                  "Premium quality product from NEXUS."}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <div className="flex items-center gap-1 rounded-full border border-border bg-bg-tertiary px-2 self-start sm:self-auto">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-bg-elevated transition-colors disabled:opacity-40"
                  >
                    <Minus size={14} className="text-text-secondary" />
                  </button>
                  <span className="w-8 text-center text-small font-semibold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(q + 1, maxQty))}
                    disabled={quantity >= maxQty}
                    aria-label="Increase quantity"
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-bg-elevated transition-colors disabled:opacity-40"
                  >
                    <Plus size={14} className="text-text-secondary" />
                  </button>
                </div>

                <button
                  onClick={handleAddToCart}
                  disabled={!product.inStock}
                  className="btn-accent flex-1 disabled:opacity-50"
                >
                  Add to Cart
                </button>
                <button
                  onClick={handleBuyNow}
                  disabled={!product.inStock || buying}
                  className="btn-primary flex-1 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {buying && <Loader2 size={16} className="animate-spin" />}
                  Buy Now
                </button>
                <WishlistButton product={product} variant="full" className="self-start sm:self-auto" />
              </div>

              <div className="flex flex-col gap-2 pt-6 border-t border-border">
                <div className="flex items-center gap-2 text-small text-text-secondary">
                  <Truck size={14} className="text-accent" />
                  Free delivery on orders above {formatPrice(siteConfig.freeShippingThreshold)}
                </div>
                <div className="flex items-center gap-2 text-small text-text-secondary">
                  <RotateCcw size={14} className="text-accent" />
                  7-day easy returns
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <ProductDetails product={product} />

      <ProductReviews key={`reviews-${product.id}`} product={product} />

      {/* Related Products */}
      {related.length > 0 && (
        <section className="section-padding border-t border-border bg-bg-secondary">
          <div className="container-custom">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6 }}
              className="mb-10"
            >
              <p className="section-label mb-3">You May Also Like</p>
              <h2 className="section-title">
                Related Products
              </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5"
            >
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </motion.div>
          </div>
        </section>
      )}

      <RecentlyViewed key={`recent-${product.id}`} excludeId={product.id} />
    </>
  );
}