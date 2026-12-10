import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X, Loader2 } from "lucide-react";
import { adminAPI, categoryAPI } from "../../services/api";
import { formatPrice } from "../../data/products";
import { useToast } from "../../context/toastcontext";
import usePageMeta from "../../hooks/usePageMeta";

const empty = {
  name: "", category_id: "", sku: "", price: "", sale_price: "", stock_quantity: "",
  short_description: "", description: "", is_active: true, is_featured: false,
};

function toForm(p) {
  return {
    name: p.name, category_id: p.category?.id || "", sku: p.sku || "", price: p.price, sale_price: p.sale_price || "",
    stock_quantity: p.stock_quantity, short_description: p.short_description || "", description: p.description || "",
    is_active: p.is_active !== false, is_featured: !!p.is_featured,
  };
}

function ProductForm({ product, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(product ? toForm(product) : { ...empty, category_id: categories[0]?.id || "" });
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, typeof v === "boolean" ? (v ? "1" : "0") : v ?? ""));
    if (image) data.append("image", image);
    try {
      const res = await adminAPI.saveProduct(product?.id, data);
      toast.success(res.data.message);
      onSaved(res.data.data, !product);
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      toast.error(err.response?.data?.message || "Couldn't save the product.");
    } finally {
      setSaving(false);
    }
  };

  const field = (k, label, props = {}) => (
    <div className={props.wide ? "sm:col-span-2" : ""}>
      <label htmlFor={`pf-${k}`} className="text-tiny font-medium text-text-secondary mb-1.5 block">{label}</label>
      {props.textarea ? (
        <textarea id={`pf-${k}`} rows={props.rows || 3} value={form[k]} onChange={set(k)} className="input" />
      ) : (
        <input id={`pf-${k}`} type={props.type || "text"} value={form[k]} onChange={set(k)} required={props.required} min={props.min} className="input" />
      )}
      {errors[k] && <p className="text-tiny text-error mt-1">{errors[k][0]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="pf-title">
      <form onSubmit={submit} className="card w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-3xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 id="pf-title" className="text-h4 font-semibold">{product ? "Edit product" : "New product"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-bg-tertiary"><X size={18} /></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("name", "Name *", { required: true, wide: true })}
          <div>
            <label htmlFor="pf-category" className="text-tiny font-medium text-text-secondary mb-1.5 block">Category *</label>
            <select id="pf-category" value={form.category_id} onChange={set("category_id")} required className="input">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {field("sku", "SKU")}
          {field("price", "Price (Rs.) *", { type: "number", required: true, min: 1 })}
          {field("sale_price", "Sale price (Rs.)", { type: "number", min: 1 })}
          {field("stock_quantity", "Stock *", { type: "number", required: true, min: 0 })}
          <div>
            <label htmlFor="pf-image" className="text-tiny font-medium text-text-secondary mb-1.5 block">{product ? "Replace main image" : "Main image"}</label>
            <input id="pf-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImage(e.target.files[0] || null)} className="input file:mr-3 file:rounded-full file:border-0 file:bg-bg-elevated file:px-3 file:py-1 file:text-text-primary" />
            {errors.image && <p className="text-tiny text-error mt-1">{errors.image[0]}</p>}
          </div>
          {field("short_description", "Short description", { textarea: true, rows: 2, wide: true })}
          {field("description", "Description (lines starting with \"- \" become highlights)", { textarea: true, rows: 6, wide: true })}
          <label className="flex items-center gap-2 text-small"><input type="checkbox" checked={form.is_active} onChange={set("is_active")} /> Visible in the shop</label>
          <label className="flex items-center gap-2 text-small"><input type="checkbox" checked={form.is_featured} onChange={set("is_featured")} /> Featured on the home page</label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
          <button type="submit" disabled={saving} className="btn-accent disabled:opacity-50">
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : "Save product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminProducts() {
  usePageMeta("Admin products");
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, {} = new, product = edit

  useEffect(() => {
    categoryAPI.list().then((res) => setCategories(res.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminAPI.products({ per_page: 100, ...(query && { search: query }) })
      .then((res) => !cancelled && setProducts(res.data.data.data))
      .catch(() => !cancelled && setProducts([]));
    return () => { cancelled = true; };
  }, [query]);

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? It disappears from the shop; past orders keep it.`)) return;
    try {
      await adminAPI.deleteProduct(p.id);
      setProducts((list) => list.filter((x) => x.id !== p.id));
      toast.success("Product deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete the product.");
    }
  };

  const saved = (p, isNew) => {
    setProducts((list) => (isNew ? [p, ...list] : list.map((x) => (x.id === p.id ? p : x))));
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={(e) => { e.preventDefault(); setProducts(null); setQuery(search.trim()); }} className="relative sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or SKU" aria-label="Search products" className="input pl-9" />
        </form>
        <button onClick={() => setEditing({})} disabled={!categories.length} className="btn-accent self-start disabled:opacity-50">
          <Plus size={16} /> Add product
        </button>
      </div>

      {products === null ? (
        <div className="card h-64 animate-pulse" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-small min-w-[720px]">
            <thead>
              <tr className="text-left text-text-muted border-b border-border">
                <th className="py-3 pl-5 pr-4 font-medium">Product</th>
                <th className="py-3 pr-4 font-medium">Category</th>
                <th className="py-3 pr-4 font-medium">Price</th>
                <th className="py-3 pr-4 font-medium">Stock</th>
                <th className="py-3 pr-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="py-3 pl-5 pr-4">
                    <div className="flex items-center gap-3">
                      <img src={p.primary_image?.image_path || p.images?.[0]?.image_path} alt="" className="h-11 w-11 rounded-lg object-cover bg-bg-tertiary" />
                      <div className="min-w-0">
                        <p className="font-medium truncate max-w-[16rem]">{p.name}</p>
                        <p className="text-tiny text-text-muted">{p.sku}{p.is_featured ? " · Featured" : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-text-secondary">{p.category?.name}</td>
                  <td className="py-3 pr-4">
                    {formatPrice(p.effective_price)}
                    {p.sale_price && <span className="ml-2 text-tiny text-text-muted line-through">{formatPrice(p.price)}</span>}
                  </td>
                  <td className={`py-3 pr-4 font-medium ${p.stock_quantity === 0 ? "text-error" : p.stock_quantity <= 5 ? "text-warning" : ""}`}>{p.stock_quantity}</td>
                  <td className="py-3 pr-5">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="rounded-full p-2 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"><Pencil size={15} /></button>
                      <button onClick={() => remove(p)} aria-label={`Delete ${p.name}`} className="rounded-full p-2 text-text-secondary hover:bg-error/10 hover:text-error"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing.id ? editing : null}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
    </div>
  );
}
