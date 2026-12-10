import { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Star, Check, Loader2 } from "lucide-react";
import { formatPrice } from "../data/products";
import { useCart } from "../context/cartcontext";
import WishlistButton from "./wishlistbutton";

const badgeColors = {
  BESTSELLER: "bg-accent text-white",
  DEAL: "bg-error text-white",
  NEW: "bg-success text-white",
  "TOP PICK": "bg-star text-bg-primary",
  FEATURED: "bg-star text-bg-primary",
};

const accentColors = {
  accent: "text-accent",
  star: "text-star",
  success: "text-success",
  purple: "text-purple-400",
};

export default function ProductCard({ product }) {
  const { addToCart, items } = useCart();
  const inCart = items.find((item) => item.id === product.id);
  const [imgError, setImgError] = useState(false);
  const [adding, setAdding] = useState(false);

  const href = `/product/${product.slug || product.id}`;
  const outOfStock = product.inStock === false;
  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  const Icon = product.icon;
  const primaryImage = product.images?.[0] || null;
  const hoverImage = product.images?.[1] || null;
  const showImage = primaryImage && !imgError;

  const handleAddToCart = async () => {
    if (adding) return;
    setAdding(true);
    await addToCart(product, 1);
    setAdding(false);
  };

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-border bg-bg-tertiary overflow-hidden transition-all duration-300 ease-smooth hover:border-border-hover hover:-translate-y-1 hover:shadow-card-hover focus-within:border-border-hover">
      {/* Image area */}
      <div className="relative aspect-square bg-gradient-to-br from-bg-elevated to-bg-secondary overflow-hidden shrink-0">
        {showImage ? (
          <>
            <img
              src={primaryImage}
              alt={product.name}
              onError={() => setImgError(true)}
              loading="lazy"
              decoding="async"
              width="600"
              height="600"
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-smooth group-hover:scale-105 ${
                hoverImage ? "group-hover:opacity-0" : ""
              }`}
            />
            {hoverImage && (
              <img
                src={hoverImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                width="600"
                height="600"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 ease-smooth group-hover:opacity-100 group-hover:scale-105"
              />
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            {Icon && (
              <Icon
                size={72}
                aria-hidden="true"
                className={`${accentColors[product.accent] || accentColors.accent} opacity-80 transition-transform duration-500 ease-smooth group-hover:scale-110`}
                strokeWidth={1.2}
              />
            )}
          </div>
        )}

        {/* Top-left: badge or out of stock */}
        {outOfStock ? (
          <span className="absolute top-3 left-3 rounded-full bg-bg-primary/85 border border-border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary z-10">
            Sold out
          </span>
        ) : (
          product.badge && (
            <span
              className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider z-10 ${
                badgeColors[product.badge] || "bg-accent text-white"
              }`}
            >
              {product.badge}
            </span>
          )
        )}

        <WishlistButton product={product} className="absolute top-2.5 right-2.5 z-20" />

        {discount > 0 && !outOfStock && (
          <span className="absolute bottom-3 right-3 rounded-full bg-error px-2.5 py-1 text-[10px] font-bold text-white z-10">
            -{discount}%
          </span>
        )}

        {inCart && (
          <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-success/95 text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider z-10">
            <Check size={10} strokeWidth={3} aria-hidden="true" />
            {inCart.quantity} in cart
          </span>
        )}
      </div>

      {/* Info area */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-tiny uppercase tracking-widest text-text-muted mb-1.5 truncate">
          {product.category && product.category !== "General" ? product.category : product.brand}
        </p>

        <h3 className="text-small font-medium text-text-primary leading-snug mb-2 line-clamp-2 min-h-[2.5rem]">
          {/* The ::after makes the whole card clickable while keeping a real link. */}
          <Link
            to={href}
            className="after:absolute after:inset-0 after:content-[''] focus:outline-none focus-visible:underline"
          >
            {product.name}
          </Link>
        </h3>

        {product.reviews > 0 && product.rating > 0 && (
          <div className="flex items-center gap-1.5 mb-2">
            <Star size={12} className="text-star" fill="currentColor" aria-hidden="true" />
            <span className="text-tiny font-medium text-text-secondary">
              {product.rating.toFixed(1)}
            </span>
            <span className="text-tiny text-text-muted">({product.reviews})</span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="flex flex-col min-w-0">
            {product.oldPrice && (
              <span className="text-tiny text-text-muted line-through">
                {formatPrice(product.oldPrice)}
              </span>
            )}
            <span className="text-body sm:text-h4 font-bold text-text-primary">
              {formatPrice(product.price)}
            </span>
          </div>

          {/* Always visible on touch screens; appears on hover on desktop. */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            aria-label={outOfStock ? `${product.name} is sold out` : `Add ${product.name} to cart`}
            className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-bg-primary transition-all duration-300 ease-smooth hover:bg-accent hover:text-white active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
          >
            {adding ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ShoppingBag size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
