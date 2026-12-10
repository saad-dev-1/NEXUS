import { useEffect } from "react";
import { siteConfig } from "../data/siteConfig";

// Adds schema.org Product data so Google can show price, stock and rating in search results.
export default function useProductSchema(product) {
  useEffect(() => {
    if (!product) return;

    const toAbsolute = (src) => {
      try {
        return new URL(src, window.location.origin).href;
      } catch {
        return null;
      }
    };

    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.shortDescription || product.description || undefined,
      sku: product.sku || undefined,
      image: (product.images || []).map(toAbsolute).filter(Boolean),
      brand: { "@type": "Brand", name: product.brand || siteConfig.brandName },
      offers: {
        "@type": "Offer",
        url: window.location.href,
        priceCurrency: "PKR",
        price: product.price,
        availability: product.inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    };

    if (product.reviews > 0 && product.rating > 0) {
      data.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: product.rating.toFixed(1),
        reviewCount: product.reviews,
      };
    }

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
    return () => script.remove();
  }, [product]);
}
