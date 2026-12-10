import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { authAPI } from "../services/api";
import usePageMeta from "../hooks/usePageMeta";

export default function ForgotPassword() {
  usePageMeta("Forgot password");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("sending");
    try {
      const res = await authAPI.forgotPassword(email.trim());
      setMessage(res.data?.message || "Check your inbox for a reset link.");
      setStatus("sent");
    } catch (err) {
      setError(err.response?.data?.errors?.email?.[0] || err.response?.data?.message || "Something went wrong. Please try again.");
      setStatus("idle");
    }
  };

  return (
    <section className="section-padding min-h-[80vh] flex items-center">
      <div className="container-custom max-w-md mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card p-8"
        >
          <div className="text-center mb-8">
            <h1 className="page-title mb-2">Forgot password?</h1>
            <p className="text-small text-text-secondary">
              Enter your email and we'll send you a link to set a new one.
            </p>
          </div>

          {status === "sent" ? (
            <div role="status" className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/10 p-4">
              <CheckCircle2 size={18} className="text-success shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-small text-text-primary">{message}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 p-3">
                  <AlertCircle size={16} className="text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-small text-error">{error}</p>
                </div>
              )}
              <label className="text-tiny font-medium text-text-secondary" htmlFor="forgot-email">
                Email
              </label>
              <div className="relative -mt-2">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input pl-10 py-3"
                />
              </div>
              <button type="submit" disabled={status === "sending"} className="btn-accent w-full mt-2 disabled:opacity-50">
                {status === "sending" ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : "Send reset link"}
              </button>
            </form>
          )}

          <p className="text-small text-text-secondary text-center mt-6">
            Remembered it?{" "}
            <Link to="/login" className="text-accent-light font-medium hover:underline">
              Back to login
            </Link>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
