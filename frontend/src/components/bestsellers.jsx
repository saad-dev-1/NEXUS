import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SectionHeading from "./sectionheading";
import ProductCard from "./productcard";
import ProductGridSkeleton from "./productskeleton";
import { productAPI } from "../services/api";
import { adaptProducts } from "../utils/productAdapter";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const SHOW_COUNT = 4;

// Real products from the store: featured ones first, then the newest.
export default function Bestsellers() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    productAPI
      .list({ sort: "latest", per_page: 12 })
      .then((res) => {
        if (cancelled) return;
        const raw = res.data.data?.data || res.data.data || [];
        const all = adaptProducts(raw).filter((p) => p.inStock);
        const featured = all.filter((p) => p.badge === "FEATURED");
        const rest = all.filter((p) => p.badge !== "FEATURED");
        setProducts([...featured, ...rest].slice(0, SHOW_COUNT));
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Nothing to show (API down or empty store): hide the section instead of an empty box.
  if (!loading && products.length === 0) return null;

  return (
    <section className="section-padding">
      <div className="container-custom">
        <SectionHeading
          label="Featured"
          title="Top picks this month"
          subtitle="Our current favourite products. Tap to add to your cart."
        />

        {loading ? (
          <ProductGridSkeleton count={SHOW_COUNT} />
        ) : (
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5"
          >
            {products.map((product) => (
              <motion.div key={product.id} variants={fadeUp}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
        )}

        <div className="flex justify-center mt-12">
          <Link to="/shop" className="btn-outline group">
            View All Products
            <ArrowRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
