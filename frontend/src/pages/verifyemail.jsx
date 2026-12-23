import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { MailCheck, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/authcontext";
import { useToast } from "../context/toastcontext";
import safeRedirect from "../utils/safeRedirect";
import usePageMeta from "../hooks/usePageMeta";

/** After sign-up: enter the 6-digit code from the email to confirm the address. */
export default function VerifyEmail() {
  usePageMeta("Confirm your email");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const next = safeRedirect(searchParams.get("redirect"));

  const done = user?.email_verified !== false;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await authAPI.verifyEmail(code.trim());
      updateUser(res.data.data);
      toast.success("Email confirmed. Thank you!");
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.response?.data?.errors?.code?.[0] || err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setNotice("");
    try {
      const res = await authAPI.resendCode();
      setNotice(res.data?.message || "A new code is on its way.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send a new code. Please wait a minute and try again.");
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
            <MailCheck size={32} className="mx-auto mb-3 text-text-secondary" aria-hidden="true" />
            <h1 className="page-title mb-2">Confirm your email</h1>
            <p className="text-small text-text-secondary">
              {done
                ? "Your email is already confirmed."
                : <>We sent a 6-digit code to <strong className="text-text-primary">{user?.email}</strong>. Enter it below to finish signing up.</>}
            </p>
          </div>

          {done ? (
            <button type="button" onClick={() => navigate(next, { replace: true })} className="btn-accent w-full disabled:opacity-50">
              Continue
            </button>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 p-3">
                  <AlertCircle size={16} className="text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-small text-error">{error}</p>
                </div>
              )}
              {notice && (
                <div role="status" className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3">
                  <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-small text-text-primary">{notice}</p>
                </div>
              )}
              <label className="text-tiny font-medium text-text-secondary" htmlFor="verify-code">
                Code
              </label>
              <input
                id="verify-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="input py-3 -mt-2 text-center text-xl tracking-[0.5em]"
              />
              <button type="submit" disabled={busy || code.length !== 6} className="btn-accent w-full disabled:opacity-50 flex items-center justify-center gap-2">
                {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                Confirm email
              </button>
              <p className="text-small text-text-secondary text-center">
                No email? Check spam, or{" "}
                <button type="button" onClick={resend} className="underline hover:text-text-primary">
                  send a new code
                </button>
                .
              </p>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
