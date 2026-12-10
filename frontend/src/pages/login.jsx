import { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, Loader2, AlertCircle, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/authcontext";
import safeRedirect from "../utils/safeRedirect";
import usePageMeta from "../hooks/usePageMeta";
import { DEMO_MODE } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, demoAdmin } = useAuth();
  usePageMeta("Log in");

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(form.email, form.password);
      navigate(safeRedirect(location.state?.from || searchParams.get("redirect")), { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.email?.[0] ||
        "Login failed. Check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const openAdminDemo = async () => {
    setError("");
    setDemoLoading(true);
    try {
      await demoAdmin();
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "The admin demo is not available right now.");
      setDemoLoading(false);
    }
  };

  return (
    <section className="section-padding min-h-[80vh] flex items-center">
      <div className="container-custom max-w-md mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl border border-border bg-bg-secondary p-8"
        >
          <div className="text-center mb-8">
            <h1 className="page-title mb-2">
              Welcome back
            </h1>
            <p className="text-small text-text-secondary">
              Login to continue shopping
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 p-3">
              <AlertCircle size={16} className="text-error shrink-0 mt-0.5" />
              <p className="text-tiny text-error">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-tiny font-medium text-text-secondary mb-1.5 block">
                Email
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="email"
                  autoComplete="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-bg-tertiary pl-10 pr-4 py-3 text-small text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-tiny font-medium text-text-secondary">
                  Password
                </label>
                <Link to="/forgot-password" className="text-tiny text-accent-light hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="password"
                  autoComplete="current-password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-border bg-bg-tertiary pl-10 pr-4 py-3 text-small text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-accent w-full flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </button>
          </form>

          <p className="text-small text-text-secondary text-center mt-6">
            Don't have an account?{" "}
            <Link to={searchParams.get("redirect") ? `/register?redirect=${encodeURIComponent(searchParams.get("redirect"))}` : "/register"} className="text-accent font-medium hover:underline">
              Sign up
            </Link>
          </p>

          {!DEMO_MODE && (
            <div className="mt-6 border-t border-border pt-6 text-center">
              <button
                type="button"
                onClick={openAdminDemo}
                disabled={demoLoading || loading}
                className="btn-outline w-full flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {demoLoading ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <LayoutDashboard size={16} aria-hidden="true" />
                )}
                {demoLoading ? "Opening the admin demo..." : "Try the admin demo"}
              </button>
              <p className="text-tiny text-text-muted mt-2">
                No sign-up. Look around the dashboard, orders and products. Changes are not saved.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}