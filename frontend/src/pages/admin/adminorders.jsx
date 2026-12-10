import { useEffect, useState } from "react";
import { Search, Phone, MapPin } from "lucide-react";
import { adminAPI } from "../../services/api";
import { formatPrice } from "../../data/products";
import { useToast } from "../../context/toastcontext";
import usePageMeta from "../../hooks/usePageMeta";
import StatusBadge from "../../components/statusbadge";

const FILTERS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"];

// The next steps an admin can take from each status (mirrors the API rules).
const NEXT = {
  pending: [["confirmed", "Confirm"], ["cancelled", "Cancel"]],
  confirmed: [["shipped", "Mark shipped"], ["cancelled", "Cancel"]],
  shipped: [["delivered", "Mark delivered"]],
};

export default function AdminOrders() {
  usePageMeta("Admin orders");
  const toast = useToast();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const params = { per_page: 50, ...(status !== "all" && { status }), ...(query && { search: query }) };
    adminAPI.orders(params)
      .then((res) => !cancelled && setOrders(res.data.data.data))
      .catch(() => !cancelled && setOrders([]));
    return () => { cancelled = true; };
  }, [status, query]);

  const changeStatus = async (order, next) => {
    if (next === "cancelled" && !window.confirm(`Cancel ${order.order_number}? Stock will be put back.`)) return;
    setBusy(order.id);
    try {
      const res = await adminAPI.updateOrderStatus(order.id, next);
      setOrders((list) => list.map((o) => (o.id === order.id ? res.data.data : o)).filter((o) => status === "all" || o.status === status));
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update the order.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => { setOrders(null); setStatus(f); }}
              className={`rounded-full border px-4 py-1.5 text-small capitalize transition-colors ${
                status === f ? "border-accent bg-accent text-white" : "border-border text-text-secondary hover:border-border-hover hover:text-text-primary"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setOrders(null); setQuery(search.trim()); }} className="relative lg:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order #, name or phone" aria-label="Search orders" className="input pl-9" />
        </form>
      </div>

      {orders === null ? (
        <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <div key={i} className="card h-28 animate-pulse" />)}</div>
      ) : orders.length === 0 ? (
        <div className="card p-10 text-center text-text-secondary">No orders here.</div>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id} className="card p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <p className="font-semibold">{o.order_number}</p>
                    <StatusBadge status={o.status} />
                    <span className="text-tiny text-text-muted">
                      {new Date(o.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                  <p className="text-small">{o.customer_name}</p>
                  <p className="text-small text-text-secondary flex items-center gap-1.5 mt-1"><Phone size={13} aria-hidden="true" /> {o.customer_phone}</p>
                  <p className="text-small text-text-secondary flex items-start gap-1.5 mt-1"><MapPin size={13} className="mt-1 shrink-0" aria-hidden="true" /> {o.shipping_address}</p>
                  <p className="text-small text-text-muted mt-2">
                    {o.items?.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-3 md:items-end shrink-0">
                  <p className="text-h4 font-bold">{formatPrice(o.total)}</p>
                  <p className="text-tiny text-text-muted uppercase">{o.payment_method} · {o.payment_status}</p>
                  <div className="flex gap-2">
                    {(NEXT[o.status] || []).map(([next, label]) => (
                      <button
                        key={next}
                        disabled={busy === o.id}
                        onClick={() => changeStatus(o, next)}
                        className={`rounded-full px-4 py-2 text-small font-medium transition-colors disabled:opacity-50 ${
                          next === "cancelled" ? "border border-error/40 text-error hover:bg-error/10" : "bg-accent text-white hover:bg-accent-hover"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
