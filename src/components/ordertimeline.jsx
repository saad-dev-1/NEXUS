import { Check, Clock, PackageCheck, Truck, Home, XCircle, RotateCcw } from "lucide-react";

const STEPS = [
  { key: "pending", label: "Order placed", icon: Clock },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "processing", label: "Packed", icon: PackageCheck },
  { key: "shipped", label: "On the way", icon: Truck },
  { key: "delivered", label: "Delivered", icon: Home },
];

// Other names backends use for the same steps.
const ALIASES = {
  placed: "pending",
  new: "pending",
  packed: "processing",
  ready_to_ship: "processing",
  dispatched: "shipped",
  in_transit: "shipped",
  out_for_delivery: "shipped",
  completed: "delivered",
};

const STOPPED = {
  cancelled: { label: "This order was cancelled", icon: XCircle, className: "border-error/30 bg-error/10 text-error" },
  canceled: { label: "This order was cancelled", icon: XCircle, className: "border-error/30 bg-error/10 text-error" },
  returned: { label: "This order was returned", icon: RotateCcw, className: "border-warning/30 bg-warning/10 text-warning" },
  refunded: { label: "This order was refunded", icon: RotateCcw, className: "border-warning/30 bg-warning/10 text-warning" },
  failed: { label: "This order could not be completed", icon: XCircle, className: "border-error/30 bg-error/10 text-error" },
};

export default function OrderTimeline({ status }) {
  const raw = String(status || "pending").toLowerCase();
  const stopped = STOPPED[raw];

  if (stopped) {
    const Icon = stopped.icon;
    return (
      <div className={`flex items-center gap-3 rounded-2xl border p-4 mb-6 ${stopped.className}`}>
        <Icon size={18} aria-hidden="true" />
        <p className="text-small font-semibold">{stopped.label}</p>
      </div>
    );
  }

  const key = ALIASES[raw] || raw;
  const current = Math.max(0, STEPS.findIndex((s) => s.key === key));

  return (
    <div className="rounded-2xl border border-border bg-bg-secondary p-5 md:p-6 mb-6">
      <h3 className="text-small font-semibold mb-5">Order progress</h3>
      <ol className="flex flex-col gap-0 sm:flex-row sm:items-start">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const Icon = done ? Check : step.icon;
          return (
            <li
              key={step.key}
              aria-current={active ? "step" : undefined}
              className="relative flex items-center gap-3 pb-5 last:pb-0 sm:flex-1 sm:flex-col sm:gap-2 sm:pb-0 sm:text-center"
            >
              {/* connector line */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5 sm:left-[calc(50%+18px)] sm:top-[17px] sm:h-0.5 sm:w-[calc(100%-36px)] ${
                    done ? "bg-accent" : "bg-border-hover"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                  done
                    ? "border-accent bg-accent text-white"
                    : active
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border-hover bg-bg-tertiary text-text-muted"
                }`}
              >
                <Icon size={15} aria-hidden="true" />
              </span>
              <span
                className={`text-tiny font-medium ${
                  done || active ? "text-text-primary" : "text-text-muted"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
