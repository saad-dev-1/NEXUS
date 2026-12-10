/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { wishlistAPI } from "../services/api";
import { adaptProduct, iconMap } from "../utils/productAdapter";
import { useAuth } from "./authcontext";
import { useToast } from "./toastcontext";

const WishlistContext = createContext(null);
const GUEST_KEY = "nexus_wishlist";

// eslint-disable-next-line no-unused-vars
const stripIcon = ({ icon, ...rest }) => rest;
const attachIcon = (p) => ({
  ...p,
  icon: iconMap[String(p.category || "").toLowerCase()] || iconMap.general,
});

const readGuest = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(GUEST_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map(attachIcon) : [];
  } catch {
    return [];
  }
};

const writeGuest = (items) => {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(items.map(stripIcon)));
  } catch {
    // Storage unavailable: wishlist still works for this visit.
  }
};

// The API may return wishlist rows ({ product: {...} }) or products directly.
const adaptWishlistResponse = (res) => {
  const raw = res.data?.data?.data || res.data?.data || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => adaptProduct(row?.product || row))
    .filter((p) => p && p.id != null);
};

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(() => (isAuthenticated ? [] : readGuest()));
  const [loading, setLoading] = useState(isAuthenticated);

  // Load on start and on login/logout. On login, guest hearts move to the account.
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!isAuthenticated) {
        setItems(readGuest());
        setLoading(false);
        return;
      }

      setLoading(true);
      const guest = readGuest();
      localStorage.removeItem(GUEST_KEY);

      try {
        let server = adaptWishlistResponse(await wishlistAPI.list());
        const serverIds = new Set(server.map((p) => p.id));
        const toAdd = guest.filter((p) => !serverIds.has(p.id));

        if (toAdd.length) {
          await Promise.allSettled(toAdd.map((p) => wishlistAPI.toggle(p.id)));
          server = adaptWishlistResponse(await wishlistAPI.list());
        }
        if (!cancelled) setItems(server);
      } catch {
        // Wishlist unavailable: keep what the guest had so nothing is lost.
        if (!cancelled) setItems(guest);
        writeGuest(guest);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const isWishlisted = useCallback((id) => items.some((p) => p.id === id), [items]);

  const toggleWishlist = async (product) => {
    const exists = items.some((p) => p.id === product.id);
    const next = exists ? items.filter((p) => p.id !== product.id) : [product, ...items];

    // Update the heart immediately; undo if the server refuses.
    setItems(next);
    if (!isAuthenticated) {
      writeGuest(next);
    } else {
      try {
        await wishlistAPI.toggle(product.id);
      } catch (err) {
        setItems(items);
        toast.error(err?.response?.data?.message || "Couldn't update your wishlist.");
        return;
      }
    }

    toast.success(exists ? "Removed from wishlist" : "Saved to wishlist", 2000);
  };

  const value = {
    items,
    loading,
    count: items.length,
    isWishlisted,
    toggleWishlist,
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
