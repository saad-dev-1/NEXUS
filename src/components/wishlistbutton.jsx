import { Heart } from "lucide-react";
import { useWishlist } from "../context/wishlistcontext";

// Heart toggle. variant "icon" sits on product cards; "full" is the product page button.
export default function WishlistButton({ product, variant = "icon", className = "" }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const active = isWishlisted(product.id);
  const label = active ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={active}
        aria-label={label}
        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors ${
          active
            ? "border-error/40 bg-error/10 text-error"
            : "border-border bg-bg-tertiary text-text-secondary hover:border-border-hover hover:text-text-primary"
        } ${className}`}
      >
        <Heart size={18} fill={active ? "currentColor" : "none"} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={label}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-bg-primary/70 backdrop-blur-sm border border-border transition-colors hover:bg-bg-primary ${
        active ? "text-error" : "text-text-secondary hover:text-text-primary"
      } ${className}`}
    >
      <Heart size={15} fill={active ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
