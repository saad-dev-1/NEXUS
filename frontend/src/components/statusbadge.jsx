// Coloured pill for an order status (admin pages).
const ORDER_STATUS_STYLES = {
  pending: "bg-warning/10 text-warning border-warning/30",
  confirmed: "bg-accent/10 text-accent-light border-accent/30",
  shipped: "bg-purple-400/10 text-purple-300 border-purple-400/30",
  delivered: "bg-success/10 text-success border-success/30",
  cancelled: "bg-error/10 text-error border-error/30",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-tiny font-semibold capitalize ${ORDER_STATUS_STYLES[status] || "border-border text-text-secondary"}`}>
      {status}
    </span>
  );
}
