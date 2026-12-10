import { NavLink, Outlet } from "react-router-dom";
import { Eye, LayoutDashboard, Package, ShoppingBag } from "lucide-react";
import { useAuth } from "../../context/authcontext";

const tabs = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/products", label: "Products", icon: Package },
];

export default function AdminLayout() {
  const { user } = useAuth();

  return (
    <section className="section-padding !pt-8">
      <div className="container-custom">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="section-label mb-2">Store admin</p>
            <h1 className="page-title">Manage NEXUS</h1>
          </div>
          <nav aria-label="Admin sections" className="flex gap-1 rounded-full border border-border bg-bg-secondary p-1 self-start">
            {tabs.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-full px-4 py-2 text-small font-medium transition-colors ${
                    isActive ? "bg-accent text-white" : "text-text-secondary hover:text-text-primary"
                  }`
                }
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        {user?.is_demo && (
          <div role="note" className="mb-6 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-4">
            <Eye size={18} className="mt-0.5 shrink-0 text-accent-light" aria-hidden="true" />
            <p className="text-small text-text-secondary">
              <span className="font-semibold text-text-primary">Read-only admin demo.</span> The orders and customers here are
              sample data. Look around freely: saving, deleting and status changes are turned off.
            </p>
          </div>
        )}
        <Outlet />
      </div>
    </section>
  );
}
