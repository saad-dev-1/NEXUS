/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cartAPI } from "../services/api";
import { iconMap } from "../utils/productAdapter";
import { useAuth } from "./authcontext";
import { useToast } from "./toastcontext";

const CartContext = createContext();
const MAX_QUANTITY = 10;
const GUEST_CART_KEY = "nexus_cart";

// Per-item limit: never above MAX_QUANTITY, and never above known stock.
export const maxQtyFor = (item) => {
  const stock = Number(item?.stockQuantity);
  return Number.isFinite(stock) && stock > 0 ? Math.min(stock, MAX_QUANTITY) : MAX_QUANTITY;
};

// Icons are React components: strip before saving, re-attach after loading.
// eslint-disable-next-line no-unused-vars
const stripIcon = ({ icon, ...rest }) => rest;

const attachIcon = (item) => {
  const categoryName =
    typeof item.category === "string" ? item.category : item.category?.name || "";
  return { ...item, icon: iconMap[categoryName.toLowerCase()] || iconMap.general };
};

const readGuestCart = () => {
  try {
    const saved = localStorage.getItem(GUEST_CART_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.map(attachIcon) : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items.map(stripIcon)));
  } catch {
    // Storage full or blocked (private mode): cart still works for this visit.
  }
};

const imagePath = (img) => (typeof img === "string" ? img : img?.image_path);

// Server cart item -> the shape the UI uses everywhere.
const adaptApiCartItem = (apiItem) => {
  const product = apiItem.product || {};
  const images = [
    imagePath(product.primary_image),
    imagePath(product.primaryImage),
    ...(Array.isArray(product.images) ? product.images.map(imagePath) : []),
    typeof product.image === "string" ? product.image : null,
  ].filter((p, i, arr) => p && arr.indexOf(p) === i);

  return attachIcon({
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand || "NEXUS",
    category: product.category,
    price: Number(apiItem.price),
    images,
    quantity: apiItem.quantity,
    cartItemId: apiItem.id,
    stockQuantity: product.manage_stock ? product.stock_quantity : null,
    inStock: true,
  });
};

const apiMessage = (err, fallback) => err?.response?.data?.message || fallback;

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(() => (isAuthenticated ? [] : readGuestCart()));
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [loading, setLoading] = useState(isAuthenticated);

  const fetchServerCart = useCallback(async () => {
    const res = await cartAPI.get();
    const apiItems = res.data.data?.items || [];
    return apiItems.filter((i) => i.product).map(adaptApiCartItem);
  }, []);

  const loadCart = useCallback(async () => {
    if (!localStorage.getItem("auth_token")) {
      setItems(readGuestCart());
      return;
    }
    try {
      setItems(await fetchServerCart());
    } catch {
      toast.error("Couldn't load your cart. Please refresh the page.");
    }
  }, [fetchServerCart, toast]);

  // Runs on first load and whenever the user logs in or out.
  // On login, the guest cart is moved into the account cart once.
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!isAuthenticated) {
        setItems(readGuestCart());
        setLoading(false);
        return;
      }

      setLoading(true);
      const guestItems = readGuestCart();
      // Clear first, so a second run of this effect can't add the same items twice.
      localStorage.removeItem(GUEST_CART_KEY);

      const failed = [];
      for (const item of guestItems) {
        try {
          await cartAPI.add({ product_id: item.id, quantity: item.quantity });
        } catch {
          failed.push(item.name);
        }
      }

      try {
        const serverItems = await fetchServerCart();
        if (!cancelled) setItems(serverItems);
      } catch {
        if (!cancelled) toast.error("Couldn't load your cart. Please refresh the page.");
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (failed.length && !cancelled) {
        toast.error(`Some items couldn't be moved to your cart: ${failed.join(", ")}`);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, fetchServerCart, toast]);

  // Returns true when the item was added, so callers can wait for it.
  const addToCart = async (product, quantity = 1) => {
    if (product.inStock === false) {
      toast.error("This product is out of stock.");
      return false;
    }

    if (isAuthenticated) {
      try {
        await cartAPI.add({ product_id: product.id, quantity });
        await loadCart();
      } catch (err) {
        toast.error(apiMessage(err, "Couldn't add to cart. Please try again."));
        return false;
      }
    } else {
      const existing = items.find((i) => i.id === product.id);
      const limit = maxQtyFor(product);
      if (existing && existing.quantity >= limit) {
        toast.info(`You can add up to ${limit} of this item.`);
        setIsCartOpen(true);
        return false;
      }
      const next = existing
        ? items.map((i) =>
            i.id === product.id ? { ...i, quantity: Math.min(i.quantity + quantity, limit) } : i
          )
        : [...items, { ...product, quantity: Math.min(quantity, limit) }];
      setItems(next);
      writeGuestCart(next);
    }

    setIsCartOpen(true);
    return true;
  };

  const removeFromCart = async (id) => {
    if (isAuthenticated) {
      const item = items.find((i) => i.id === id);
      if (!item?.cartItemId) return;
      try {
        await cartAPI.remove(item.cartItemId);
        await loadCart();
      } catch (err) {
        toast.error(apiMessage(err, "Couldn't remove the item. Please try again."));
      }
    } else {
      const next = items.filter((i) => i.id !== id);
      setItems(next);
      writeGuestCart(next);
    }
  };

  const updateQuantity = async (id, quantity) => {
    if (quantity < 1) return removeFromCart(id);

    const item = items.find((i) => i.id === id);
    if (!item) return;
    const clamped = Math.min(quantity, maxQtyFor(item));

    if (isAuthenticated) {
      if (!item.cartItemId) return;
      // Update the screen immediately, then confirm with the server.
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: clamped } : i)));
      try {
        await cartAPI.update(item.cartItemId, { quantity: clamped });
      } catch (err) {
        toast.error(apiMessage(err, "Couldn't update quantity."));
        await loadCart();
      }
    } else {
      const next = items.map((i) => (i.id === id ? { ...i, quantity: clamped } : i));
      setItems(next);
      writeGuestCart(next);
    }
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await cartAPI.clear();
      } catch {
        // Server clears the cart when an order is placed anyway.
      }
    } else {
      writeGuestCart([]);
    }
    setItems([]);
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  const value = {
    items,
    isCartOpen,
    loading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    loadCart,
    totalItems,
    totalPrice,
    MAX_QUANTITY,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
