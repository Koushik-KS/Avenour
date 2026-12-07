import { useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiLock,
  FiMail,
  FiUser,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { extractApiError } from "../services/api";

export function SignUpPage() {
  useDocumentTitle("Sign Up");
  const { signUp } = useAvenour();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanedName = fullName.trim();
    const cleanedEmail = email.trim();

    if (cleanedName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!cleanedEmail) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must include at least one letter and one number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await signUp({
        full_name: cleanedName,
        email: cleanedEmail,
        password,
        confirm_password: confirmPassword,
      });
      setSuccess("Account created. Redirecting to your dashboard...");
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Unable to create account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/20 via-charcoal-900 to-red-500/20 text-cyan-400 shadow-glowCyan">
            <FiActivity className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-widest text-white">
            AVENOUR
          </h1>
          <p className="text-xs text-slate-400">
            Create your private Human Digital Twin account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel p-7 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Create Account</h2>
            <p className="mt-1 text-xs text-slate-400">
              All your lifestyle records, 3D Digital Twin context, and AI
              conversations are strictly scoped to your account.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/40 bg-cyan-950/30 p-3 text-xs text-cyan-100">
              <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Full Name
              </label>
              <div className="relative">
                <FiUser className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Email Address
              </label>
              <div className="relative">
                <FiMail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signup-email"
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
                htmlFor="signup-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <FiLock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, include letter & number"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-confirm"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Confirm Password
              </label>
              <div className="relative">
                <FiLock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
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
            <span>{submitting ? "Creating account..." : "Create Account"}</span>
            <FiArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-xs text-slate-400">
            Already have an account?{" "}
            <Link
              to="/signin"
              className="font-semibold text-cyan-400 hover:text-cyan-300 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
