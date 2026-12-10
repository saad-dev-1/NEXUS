import { Info } from "lucide-react";
import { DEMO_MODE } from "../services/api";

const RUN_LOCALLY_URL = "https://github.com/saad-dev-1/NEXUS#run-it-locally";

export default function DemoBanner() {
  if (!DEMO_MODE) return null;

  return (
    <div className="border-b border-accent/20 bg-accent/10 px-4 py-2 text-center text-xs text-text-secondary sm:text-sm">
      <Info className="mr-1.5 inline h-4 w-4 -translate-y-px text-accent-light" aria-hidden="true" />
      Live preview: browse the store, cart and wishlist. Accounts, checkout and the admin panel
      run with the backend.{" "}
      <a
        href={RUN_LOCALLY_URL}
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-accent-light underline-offset-2 hover:underline"
      >
        Run it locally →
      </a>
    </div>
  );
}
