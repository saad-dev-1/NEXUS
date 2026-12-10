import { useEffect, useState } from "react";
import { MapPin, Plus, Pencil, Trash2, Loader2, Star } from "lucide-react";
import { addressAPI } from "../services/api";
import { useAuth } from "../context/authcontext";
import { useToast } from "../context/toastcontext";
import AddressForm, {
  emptyAddress,
  validateAddress,
  toApiAddress,
  formatAddressLine,
} from "./addressform";

const apiError = (err, fallback) => {
  const errors = err?.response?.data?.errors;
  return (errors && Object.values(errors)[0]?.[0]) || err?.response?.data?.message || fallback;
};

// Saved delivery addresses: add, edit, delete, choose default.
export default function AddressBook() {
  const { user } = useAuth();
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // editing: null = closed, "new" = adding, otherwise the address id being edited
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyAddress(user));
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const reload = async () => {
    const res = await addressAPI.list();
    setAddresses(res.data?.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    addressAPI
      .list()
      .then((res) => {
        if (!cancelled) setAddresses(res.data?.data || []);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openNew = () => {
    setForm({ ...emptyAddress(user), is_default: addresses.length === 0 });
    setFormError("");
    setEditing("new");
  };

  const openEdit = (addr) => {
    setForm({ ...emptyAddress(user), ...addr });
    setFormError("");
    setEditing(addr.id);
  };

  const close = () => {
    setEditing(null);
    setFormError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const err = validateAddress(form);
    if (err) return setFormError(err);

    setSaving(true);
    try {
      if (editing === "new") await addressAPI.create(toApiAddress(form));
      else await addressAPI.update(editing, toApiAddress(form));
      await reload();
      toast.success(editing === "new" ? "Address added" : "Address updated");
      close();
    } catch (error) {
      setFormError(apiError(error, "Couldn't save the address. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addr) => {
    if (!window.confirm(`Delete the address "${addr.label || formatAddressLine(addr)}"?`)) return;
    setBusyId(addr.id);
    try {
      await addressAPI.remove(addr.id);
      setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
      toast.success("Address deleted");
    } catch (error) {
      toast.error(apiError(error, "Couldn't delete the address."));
    } finally {
      setBusyId(null);
    }
  };

  const handleMakeDefault = async (addr) => {
    setBusyId(addr.id);
    try {
      await addressAPI.update(addr.id, { ...addr, is_default: true });
      await reload();
      toast.success("Default address updated");
    } catch (error) {
      toast.error(apiError(error, "Couldn't change the default address."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-bg-secondary p-6 md:p-8 mb-6">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <h2 className="text-h4 font-bold flex items-center gap-2">
          <MapPin size={18} className="text-accent" aria-hidden="true" />
          Saved Addresses
        </h2>
        {editing === null && !loading && !loadFailed && (
          <button onClick={openNew} className="flex items-center gap-1.5 text-small font-medium text-accent-light hover:underline">
            <Plus size={14} aria-hidden="true" /> Add address
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 size={20} className="animate-spin text-accent" />
        </div>
      ) : loadFailed ? (
        <p className="text-small text-text-muted">Your addresses couldn't be loaded right now.</p>
      ) : (
        <>
          {editing !== null && (
            <form onSubmit={handleSave} className="mb-6 rounded-2xl border border-accent/30 bg-bg-tertiary/40 p-4 sm:p-5">
              <h3 className="text-small font-semibold mb-4">
                {editing === "new" ? "New address" : "Edit address"}
              </h3>
              <AddressForm
                value={form}
                onChange={(field, value) => setForm((prev) => ({ ...prev, [field]: value }))}
                idPrefix="book"
              />
              {formError && (
                <p className="text-tiny text-error mt-3" role="alert">
                  {formError}
                </p>
              )}
              <div className="flex gap-3 mt-5">
                <button type="submit" disabled={saving} className="btn-accent inline-flex items-center gap-2 disabled:opacity-50">
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  Save address
                </button>
                <button type="button" onClick={close} className="btn-outline">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 && editing === null ? (
            <p className="text-small text-text-secondary">
              No saved addresses yet. Add one to check out faster.
            </p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <li key={addr.id} className="rounded-2xl border border-border bg-bg-tertiary p-4 flex flex-col gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-small font-semibold">{addr.full_name}</span>
                      {addr.label && (
                        <span className="rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[10px] font-bold uppercase">
                          {addr.label}
                        </span>
                      )}
                      {addr.is_default && (
                        <span className="rounded-full bg-success/15 text-success px-2 py-0.5 text-[10px] font-bold uppercase">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-tiny text-text-secondary">{addr.phone}</p>
                    <p className="text-tiny text-text-secondary mt-0.5 break-words">{formatAddressLine(addr)}</p>
                  </div>
                  <div className="flex items-center gap-4 mt-auto text-tiny font-medium">
                    <button onClick={() => openEdit(addr)} className="flex items-center gap-1 text-text-secondary hover:text-text-primary">
                      <Pencil size={12} aria-hidden="true" /> Edit
                    </button>
                    {!addr.is_default && (
                      <button
                        onClick={() => handleMakeDefault(addr)}
                        disabled={busyId === addr.id}
                        className="flex items-center gap-1 text-text-secondary hover:text-text-primary disabled:opacity-50"
                      >
                        <Star size={12} aria-hidden="true" /> Make default
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(addr)}
                      disabled={busyId === addr.id}
                      aria-label={`Delete address ${addr.label || ""}`}
                      className="ml-auto flex items-center gap-1 text-error hover:underline disabled:opacity-50"
                    >
                      {busyId === addr.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} aria-hidden="true" />}
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
