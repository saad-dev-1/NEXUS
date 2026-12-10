import { Check } from "lucide-react";

// Turns the plain-text product description into paragraphs and a feature list.
// Lines starting with "- " become bullet points; everything else is a paragraph.
function parseDescription(text) {
  const paragraphs = [];
  const features = [];
  String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      if (line.startsWith("- ")) features.push(line.slice(2));
      else paragraphs.push(line);
    });
  return { paragraphs, features };
}

export default function ProductDetails({ product }) {
  const { paragraphs, features } = parseDescription(product.description);
  if (!paragraphs.length && !features.length) return null;

  return (
    <section className="section-padding border-t border-border" aria-labelledby="details-heading">
      <div className="container-custom grid gap-10 lg:grid-cols-2">
        <div>
          <h2 id="details-heading" className="section-title mb-6">
            Product details
          </h2>
          <div className="space-y-4 text-body text-text-secondary leading-relaxed max-w-prose">
            {paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        {features.length > 0 && (
          <div className="card p-6 md:p-8 self-start">
            <h3 className="text-small font-semibold uppercase tracking-wider text-text-muted mb-5">
              Highlights
            </h3>
            <ul className="space-y-4">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-body">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10">
                    <Check size={14} className="text-accent" aria-hidden="true" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
