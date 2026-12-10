import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, ArrowRight, TrendingUp, Loader2 } from "lucide-react";
import { productAPI } from "../services/api";
import { adaptProducts } from "../utils/productAdapter";
import { formatPrice } from "../data/products";

const popularSearches = ["Headphones", "Power Bank", "Case", "LED", "Charger"];

export default function SearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Reset state when modal opens/closes (React 19 pattern — no setState in effect)
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setQuery("");
      setResults([]);
    }
  }

  // Reset results when query changes (React 19 pattern)
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
    }
  }

  const handleClose = () => {
    onClose();
  };

  // Enter opens the full results page in the shop.
  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onClose();
    navigate(`/shop?search=${encodeURIComponent(q)}`);
  };

  // Focus input + body scroll lock
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Escape key handler
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") handleClose();
    };
    if (isOpen) document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Debounced API search
  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) return;

    let cancelled = false;

    const timer = setTimeout(() => {
      setLoading(true);

      productAPI
        .list({ search: trimmed, per_page: 10 })
        .then((res) => {
          if (cancelled) return;
          const raw = res.data.data?.data || res.data.data || [];
          setResults(adaptProducts(raw));
        })
        .catch((err) => {
          if (cancelled) return;
          console.error("Search failed:", err);
          setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const showResults = query.trim().length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="fixed top-0 left-0 right-0 z-[90] px-4 pt-6 md:pt-10"
          >
            <div className="container-custom max-w-3xl mx-auto">
              <div className="rounded-3xl border border-border bg-bg-secondary shadow-2xl overflow-hidden">
                <form onSubmit={handleSubmit} role="search" className="flex items-center gap-3 px-5 py-4 border-b border-border">
                  <Search size={20} className="text-text-muted shrink-0" />
                  <input
                    ref={inputRef}
                    type="search"
                    enterKeyHint="search"
                    aria-label="Search products"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search products, brands, categories..."
                    className="flex-1 bg-transparent text-body text-text-primary placeholder:text-text-muted outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close search"
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-bg-tertiary transition-colors shrink-0"
                  >
                    <X size={18} className="text-text-secondary" />
                  </button>
                </form>

                <div className="max-h-[60vh] overflow-y-auto">
                  {!showResults ? (
                    <div className="p-5">
                      <div className="flex items-center gap-2 mb-4">
                        <TrendingUp size={14} className="text-accent" />
                        <p className="text-tiny font-semibold uppercase tracking-widest text-text-muted">
                          Popular Searches
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {popularSearches.map((term) => (
                          <button
                            key={term}
                            onClick={() => setQuery(term)}
                            className="rounded-full border border-border bg-bg-tertiary px-4 py-2 text-small text-text-secondary hover:border-accent hover:text-accent hover:bg-accent-soft transition-all duration-200"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : loading ? (
                    <div className="flex justify-center py-12">
                      <Loader2 size={24} className="animate-spin text-accent" />
                    </div>
                  ) : results.length > 0 ? (
                    <div className="p-2">
                      <p className="px-3 py-2 text-tiny uppercase tracking-widest text-text-muted">
                        {results.length} result{results.length !== 1 ? "s" : ""}
                      </p>
                      {results.map((product) => {
                        const Icon = product.icon;
                        return (
                          <Link
                            key={product.id}
                            to={`/product/${product.slug || product.id}`}
                            onClick={handleClose}
                            className="group flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-bg-tertiary transition-colors"
                          >
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bg-elevated overflow-hidden">
                              {product.images?.[0] ? (
                                <img
                                  src={product.images[0]}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <>
                                  <div className="absolute h-8 w-8 rounded-full bg-accent/15 blur-lg" />
                                  {Icon && (
                                    <Icon
                                      size={22}
                                      className="relative text-accent"
                                      strokeWidth={1.5}
                                    />
                                  )}
                                </>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-tiny uppercase tracking-widest text-text-muted mb-0.5">
                                {product.brand}
                              </p>
                              <p className="text-small font-medium text-text-primary truncate group-hover:text-accent transition-colors">
                                {product.name}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-small font-bold text-text-primary hidden sm:block">
                                {formatPrice(product.price)}
                              </span>
                              <ArrowRight
                                size={14}
                                className="text-text-muted group-hover:text-accent group-hover:translate-x-1 transition-all"
                              />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-12 text-center">
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-bg-tertiary mb-4">
                        <Search size={22} className="text-text-muted" />
                      </div>
                      <p className="text-small font-medium text-text-primary mb-1">
                        No results for "{query}"
                      </p>
                      <p className="text-tiny text-text-secondary">
                        Try a different keyword
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-border px-5 py-3 flex items-center justify-between text-tiny text-text-muted">
                  <span className="hidden sm:block">
                    <kbd className="rounded border border-border bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px]">
                      ESC
                    </kbd>{" "}
                    to close
                  </span>
                  {showResults && results.length > 0 ? (
                    <Link
                      to={`/shop?search=${encodeURIComponent(query.trim())}`}
                      onClick={handleClose}
                      className="font-medium text-accent hover:underline"
                    >
                      See all results →
                    </Link>
                  ) : (
                    <span>Press Enter to see all results</span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}