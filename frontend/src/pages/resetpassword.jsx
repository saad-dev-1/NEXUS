import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Loader2, AlertCircle } from "lucide-react";
import { authAPI } from "../services/api";
import { useToast } from "../context/toastcontext";
import usePageMeta from "../hooks/usePageMeta";

export default function ResetPassword() {
  usePageMeta("Set a new password");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = params.get("token") || "";
  const email = params.get("email") || "";

  const [form, setForm] = useState({ password: "", password_confirmation: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Use at least 8 characters.");
    if (form.password !== form.password_confirmation) return setError("The two passwords don't match.");

    setLoading(true);
    try {
      const res = await authAPI.resetPassword({ token, email, ...form });
      toast.success(res.data?.message || "Password updated. Please log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError((errors && Object.values(errors)[0]?.[0]) || err.response?.data?.message || "Couldn't reset your password.");
    } finally {
      setLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <section className="section-padding min-h-[70vh] flex items-center">
        <div className="container-custom max-w-md mx-auto card p-8 text-center">
          <h1 className="page-title mb-3">Link not valid</h1>
          <p className="text-small text-text-secondary mb-6">This reset link is incomplete. Please request a new one.</p>
          <Link to="/forgot-password" className="btn-accent">Request a new link</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section-padding min-h-[80vh] flex items-center">
      <div className="container-custom max-w-md mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="card p-8">
          <div className="text-center mb-8">
            <h1 className="page-title mb-2">Set a new password</h1>
            <p className="text-small text-text-secondary">for {email}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 p-3">
                <AlertCircle size={16} className="text-error shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-small text-error">{error}</p>
              </div>
            )}
            {[
              { name: "password", label: "New password", auto: "new-password" },
              { name: "password_confirmation", label: "Confirm new password", auto: "new-password" },
            ].map((f) => (
              <div key={f.name}>
                <label htmlFor={`reset-${f.name}`} className="text-tiny font-medium text-text-secondary mb-1.5 block">{f.label}</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                  <input
                    id={`reset-${f.name}`}
                    type="password"
                    autoComplete={f.auto}
                    required
                    minLength={8}
                    value={form[f.name]}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    className="input pl-10 py-3"
                  />
                </div>
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-accent w-full mt-2 disabled:opacity-50">
              {loading ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : "Save new password"}
            </button>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
