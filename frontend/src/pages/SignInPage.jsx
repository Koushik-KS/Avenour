import { useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiLock,
  FiMail,
} from "react-icons/fi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { extractApiError } from "../services/api";

export function SignInPage() {
  useDocumentTitle("Sign In");
  const { signIn } = useAvenour();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/20 via-charcoal-900 to-red-500/20 text-cyan-400 shadow-glowCyan">
            <FiActivity className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-widest text-white">
            AVENOUR
          </h1>
          <p className="text-xs text-slate-400">
            Your Life. Your Body. Your Digital Twin.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel p-7 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Sign In</h2>
            <p className="mt-1 text-xs text-slate-400">
              Access your personal Human Digital Twin and lifestyle records.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="signin-email"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Email Address
              </label>
              <div className="relative">
                <FiMail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signin-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <FiLock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field pl-10"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3"
          >
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
            <FiArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-xs text-slate-400">
            New to AVENOUR?{" "}
            <Link
              to="/signup"
              className="font-semibold text-cyan-400 hover:text-cyan-300 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
