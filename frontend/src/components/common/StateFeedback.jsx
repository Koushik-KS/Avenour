import {
  FiAlertTriangle,
  FiCheckCircle,
  FiInbox,
  FiLoader,
  FiRefreshCw,
} from "react-icons/fi";
import { Link } from "react-router-dom";

export function LoadingState({ message = "Loading data..." }) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center gap-3 p-10 text-center">
      <FiLoader className="h-7 w-7 animate-spin text-cyan-400" />
      <p className="text-sm text-slate-300">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}) {
  return (
    <div className="glass-panel border-red-500/30 bg-red-950/10 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <h3 className="text-sm font-semibold text-red-200">{title}</h3>
            {message && (
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {message}
              </p>
            )}
          </div>
        </div>
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn-secondary shrink-0">
            <FiRefreshCw className="h-4 w-4" />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = FiInbox,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center gap-4 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
        <Icon className="h-7 w-7" />
      </div>
      <div className="max-w-md space-y-1.5">
        <h3 className="text-base font-semibold text-slate-100">{title}</h3>
        <p className="text-sm leading-relaxed text-slate-400">{description}</p>
      </div>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function StatusBanner({ type = "success", message, onDismiss }) {
  if (!message) return null;
  const isError = type === "error";
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isError
          ? "border-red-500/40 bg-red-950/30 text-red-200"
          : "border-cyan-500/40 bg-cyan-950/30 text-cyan-100"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <FiAlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
        ) : (
          <FiCheckCircle className="h-4 w-4 shrink-0 text-cyan-400" />
        )}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs text-slate-400 hover:text-slate-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
