import { Link } from "react-router-dom";
import { Heart, ArrowRight } from "lucide-react";
import ProductCard from "../components/productcard";
import ProductGridSkeleton from "../components/productskeleton";
import { useWishlist } from "../context/wishlistcontext";
import { useAuth } from "../context/authcontext";
import usePageMeta from "../hooks/usePageMeta";

export default function Wishlist() {
  usePageMeta("My wishlist");
  const { items, loading, count } = useWishlist();
  const { isAuthenticated } = useAuth();

  return (
    <section className="section-padding">
      <div className="container-custom">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-[-0.03em] mb-1">
            Wishlist
          </h1>
          <p className="text-small text-text-secondary">
            {count > 0 ? `${count} saved item${count !== 1 ? "s" : ""}` : "Save products you like for later"}
          </p>
          {!isAuthenticated && count > 0 && (
            <p className="mt-3 text-tiny text-text-muted">
              <Link to="/login?redirect=/wishlist" className="text-accent hover:underline">
                Log in
              </Link>{" "}
              to keep your wishlist on all your devices.
            </p>
          )}
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : count === 0 ? (
          <div className="rounded-3xl border border-border bg-bg-tertiary p-12 md:p-20 text-center">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-bg-elevated mb-5">
              <Heart size={28} className="text-text-muted" />
            </div>
            <h2 className="text-h4 font-semibold mb-2">Your wishlist is empty</h2>
            <p className="text-small text-text-secondary mb-6">
              Tap the heart on any product to save it here.
            </p>
            <Link to="/shop" className="btn-accent group inline-flex">
              Browse products
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
