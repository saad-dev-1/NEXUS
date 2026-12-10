/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import ProductCard from "./productcard";
import { iconMap } from "../utils/productAdapter";

const KEY = "nexus_recently_viewed";
const MAX = 8;

// eslint-disable-next-line no-unused-vars
const stripIcon = ({ icon, ...rest }) => rest;

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Call when a product page loads.
export function recordProductView(product) {
  if (!product?.id) return;
  try {
    const next = [stripIcon(product), ...read().filter((p) => p.id !== product.id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: nothing to remember.
  }
}

export default function RecentlyViewed({ excludeId }) {
  // Read once when the section mounts; parent remounts it per product via key.
  const [items] = useState(() =>
    read()
      .filter((p) => p.id !== excludeId)
      .slice(0, 4)
      .map((p) => ({
        ...p,
        icon: iconMap[String(p.category || "").toLowerCase()] || iconMap.general,
      }))
  );

  if (items.length === 0) return null;

  return (
    <section className="section-padding border-t border-border" aria-labelledby="recent-heading">
      <div className="container-custom">
        <p className="section-label mb-3">Pick up where you left off</p>
        <h2 id="recent-heading" className="text-2xl md:text-3xl font-extrabold tracking-[-0.03em] mb-10">
          Recently viewed
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
