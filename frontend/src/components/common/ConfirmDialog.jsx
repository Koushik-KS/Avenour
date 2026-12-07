import { FiAlertTriangle, FiX } from "react-icons/fi";

export function ConfirmDialog({
  open,
  title = "Confirm Action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="glass-panel w-full max-w-md border-slate-700/90 p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                destructive
                  ? "border-red-500/40 bg-red-500/15 text-red-400"
                  : "border-cyan-500/40 bg-cyan-500/15 text-cyan-400"
              }`}
            >
              <FiAlertTriangle className="h-4 w-4" />
            </div>
            <h3
              id="confirm-dialog-title"
              className="text-base font-semibold text-white"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-slate-100"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">{message}</p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn-secondary text-xs"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`${destructive ? "btn-accent-red" : "btn-primary"} text-xs`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
