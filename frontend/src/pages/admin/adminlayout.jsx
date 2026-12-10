import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag } from "lucide-react";

const tabs = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/products", label: "Products", icon: Package },
];

export default function AdminLayout() {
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
        <Outlet />
      </div>
    </section>
  );
}
