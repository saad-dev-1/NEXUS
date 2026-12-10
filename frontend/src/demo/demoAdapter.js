// Demo mode: the hosted preview has no backend, so catalog requests are
// answered from a snapshot of the seeded store (catalog.json). Anything that
// needs the real API (accounts, checkout, admin) gets a friendly 503.
import catalog from "./catalog.json";

export const DEMO_MESSAGE =
  "This is the live preview. Accounts, checkout and the admin panel need the backend: run NEXUS locally to try them.";

const ok = (config, data, status = 200) => ({
  data: { success: true, message: "OK", data },
  status,
  statusText: "OK",
  headers: {},
  config,
});

const fail = (config, status, message) => {
  const error = new Error(message);
  error.config = config;
  error.isAxiosError = true;
  error.response = {
    data: { success: false, message },
    status,
    statusText: "Error",
    headers: {},
    config,
  };
  return Promise.reject(error);
};

const price = (p) => p.effective_price ?? p.sale_price ?? p.price;

const matches = (p, term) => {
  const t = term.toLowerCase();
  return [p.name, p.short_description, p.sku, p.category?.name].some((v) =>
    String(v || "").toLowerCase().includes(t)
  );
};

const sorters = {
  price_asc: (a, b) => price(a) - price(b),
  price_desc: (a, b) => price(b) - price(a),
  name_asc: (a, b) => a.name.localeCompare(b.name),
  rating: (a, b) =>
    b.average_rating - a.average_rating || b.approved_reviews_count - a.approved_reviews_count,
  newest: (a, b) => b.id - a.id,
};

function listProducts(params = {}) {
  let items = [...catalog.products];
  if (params.category) items = items.filter((p) => p.category?.slug === params.category);
  if (params.search?.trim()) items = items.filter((p) => matches(p, params.search.trim()));
  if (params.featured && params.featured !== "0") items = items.filter((p) => p.is_featured);
  if (sorters[params.sort]) items.sort(sorters[params.sort]);

  const perPage = Math.min(Math.max(Number(params.per_page) || 12, 1), 50);
  const page = Math.max(Number(params.page) || 1, 1);
  return {
    data: items.slice((page - 1) * perPage, page * perPage),
    meta: {
      current_page: page,
      last_page: Math.max(Math.ceil(items.length / perPage), 1),
      per_page: perPage,
      total: items.length,
    },
  };
}

export default async function demoAdapter(config) {
  const method = (config.method || "get").toLowerCase();
  const path = (config.url || "").split("?")[0].replace(/^\/+/, "");
  const parts = path.split("/");

  if (method === "get") {
    if (path === "categories") return ok(config, catalog.categories);
    if (parts[0] === "categories" && parts.length === 2) {
      const cat = catalog.categories.find((c) => c.slug === parts[1]);
      return cat ? ok(config, cat) : fail(config, 404, "Category not found.");
    }
    if (path === "products") return ok(config, listProducts(config.params));
    if (parts[0] === "products" && parts.length >= 2) {
      const product = catalog.products.find((p) => p.slug === parts[1]);
      if (!product) return fail(config, 404, "Product not found.");
      if (parts[2] === "reviews") return ok(config, catalog.reviews[product.slug] || []);
      if (parts.length === 2) return ok(config, product);
    }
  }

  return fail(config, 503, DEMO_MESSAGE);
}
