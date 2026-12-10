import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { XCircle, Package, MessageCircle } from "lucide-react";
import { siteConfig } from "../data/siteConfig";
import usePageMeta from "../hooks/usePageMeta";

export default function OrderFailed() {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get("order");
  usePageMeta("Payment failed");

  const whatsappText = encodeURIComponent(
    `Hi ${siteConfig.brandName}, my online payment failed${
      orderNumber ? ` for order ${orderNumber}` : ""
    }. Can you help me pay or switch to Cash on Delivery?`
  );

  return (
    <section className="section-padding min-h-[70vh] flex items-center">
      <div className="container-custom max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl border border-border bg-bg-secondary p-8 md:p-12 text-center"
        >
          <div className="flex justify-center mb-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-error/15">
              <XCircle size={48} className="text-error" />
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-[-0.03em] mb-3">
            Payment didn't go through
          </h1>

          {orderNumber && (
            <p className="text-body text-text-secondary mb-2">
              Order Number: <span className="font-bold text-accent">{orderNumber}</span>
            </p>
          )}

          <p className="text-small text-text-muted mb-8 max-w-md mx-auto">
            Your order is saved, but it hasn't been paid yet. Message us on WhatsApp and we'll help
            you pay or switch it to Cash on Delivery.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`https://wa.me/${siteConfig.whatsappNumber}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-accent inline-flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} />
              Get help on WhatsApp
            </a>
            <Link to="/orders" className="btn-primary inline-flex items-center justify-center gap-2">
              <Package size={16} />
              View my orders
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
