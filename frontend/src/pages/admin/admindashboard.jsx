import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, ShoppingBag, Clock, Users, AlertTriangle } from "lucide-react";
import { adminAPI } from "../../services/api";
import { formatPrice } from "../../data/products";
import usePageMeta from "../../hooks/usePageMeta";
import StatusBadge from "../../components/statusbadge";

function Stat({ icon: Icon, label, value, tone = "text-accent-light bg-accent/10" }) {
  return (
    <div className="card p-5">
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={18} aria-hidden="true" />
      </div>
      <p className="text-small text-text-secondary">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  usePageMeta("Admin dashboard");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminAPI.dashboard().then((res) => setData(res.data.data)).catch(() => setError("Couldn't load the dashboard."));
  }, []);

  if (error) return <p className="text-error">{error}</p>;
  if (!data) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-36 animate-pulse" />)}</div>;

  const max = Math.max(1, ...data.revenue_last_14_days.map((d) => d.revenue));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat icon={Wallet} label="Revenue" value={formatPrice(data.revenue)} />
        <Stat icon={ShoppingBag} label="Orders" value={data.orders} tone="text-purple-300 bg-purple-400/10" />
        <Stat icon={Clock} label="Waiting to confirm" value={data.pending_orders} tone="text-warning bg-warning/10" />
        <Stat icon={Users} label="Customers" value={data.customers} tone="text-success bg-success/10" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-h4 font-semibold mb-1">Revenue, last 14 days</h2>
          <p className="text-small text-text-secondary mb-6">Cancelled orders are not counted.</p>
          <div className="flex h-48 items-end gap-1.5" role="img" aria-label="Daily revenue for the last 14 days">
            {data.revenue_last_14_days.map((d) => (
              <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end h-full">
                <div
                  className="w-full rounded-t-md bg-accent/70 transition-colors group-hover:bg-accent"
                  style={{ height: `${Math.max(2, (d.revenue / max) * 100)}%` }}
                />
                <span className="pointer-events-none absolute -top-8 whitespace-nowrap rounded-md bg-bg-elevated px-2 py-1 text-tiny opacity-0 group-hover:opacity-100">
                  {formatPrice(d.revenue)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-tiny text-text-muted">
            <span>{new Date(data.revenue_last_14_days[0].date).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</span>
            <span>Today</span>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-h4 font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-warning" aria-hidden="true" /> Low stock
          </h2>
          {data.low_stock.length === 0 ? (
            <p className="text-small text-text-secondary">Everything is well stocked.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.low_stock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 text-small">
                  <Link to={`/product/${p.slug}`} className="truncate hover:text-accent-light">{p.name}</Link>
                  <span className={`shrink-0 font-semibold ${p.stock_quantity === 0 ? "text-error" : "text-warning"}`}>
                    {p.stock_quantity} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-h4 font-semibold">Recent orders</h2>
          <Link to="/admin/orders" className="text-small text-accent-light hover:underline">View all</Link>
        </div>
        {data.recent_orders.length === 0 ? (
          <p className="text-small text-text-secondary">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-small">
              <thead>
                <tr className="text-left text-text-muted border-b border-border">
                  <th className="py-2 pr-4 font-medium">Order</th>
                  <th className="py-2 pr-4 font-medium">Customer</th>
                  <th className="py-2 pr-4 font-medium">Total</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.map((o) => (
                  <tr key={o.id} className="border-b border-border last:border-0">
                    <td className="py-3 pr-4 font-medium">{o.order_number}</td>
                    <td className="py-3 pr-4 text-text-secondary">{o.customer_name}</td>
                    <td className="py-3 pr-4">{formatPrice(o.total)}</td>
                    <td className="py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
