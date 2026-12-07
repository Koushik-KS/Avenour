import { useCallback, useEffect, useState } from "react";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiCpu,
  FiEye,
  FiEyeOff,
  FiKey,
  FiLoader,
  FiRefreshCw,
  FiSave,
  FiServer,
  FiShield,
  FiTrash2,
  FiX,
  FiXCircle,
  FiZap,
} from "react-icons/fi";
import { useAvenour } from "../../context/AvenourContext";
import { avenourApi, extractApiError } from "../../services/api";

function StatusBadge({ ok, trueLabel, falseLabel }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        ok
          ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-300"
          : "border-red-500/40 bg-red-500/15 text-red-300"
      }`}
    >
      {ok ? (
        <FiCheckCircle className="h-3 w-3 shrink-0" />
      ) : (
        <FiXCircle className="h-3 w-3 shrink-0" />
      )}
      <span>{ok ? trueLabel : falseLabel}</span>
    </span>
  );
}

export function ConnectionStatusPopover({ open, onClose }) {
  const { isAuthenticated, clearSessionState } = useAvenour();
  const [loading, setLoading] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [backendError, setBackendError] = useState(null);
  const [authVerified, setAuthVerified] = useState(isAuthenticated);

  // Custom Gemini API Configuration state (collapsed by default; never stored in browser storage)
  const [customExpanded, setCustomExpanded] = useState(false);
  const [customApiKey, setCustomApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [customSaving, setCustomSaving] = useState(false);
  const [customTesting, setCustomTesting] = useState(false);
  const [customClearing, setCustomClearing] = useState(false);
  const [customFeedback, setCustomFeedback] = useState(null);

  const checkConnections = useCallback(async () => {
    setLoading(true);
    setBackendError(null);

    let healthRes = null;
    let healthErr = null;
    let meOk = false;

    try {
      healthRes = await avenourApi.getHealth({ check_gemini: true });
    } catch (err) {
      healthErr = extractApiError(
        err,
        "Unable to connect to the AVENOUR FastAPI backend."
      );
    }

    if (!healthErr) {
      try {
        await avenourApi.getMe();
        meOk = true;
      } catch (err) {
        meOk = false;
        if (err?.response?.status === 401) {
          clearSessionState();
        }
      }
    } else {
      meOk = isAuthenticated;
    }

    setStatusData(healthRes);
    setBackendError(healthErr);
    setAuthVerified(meOk);
    setCheckedAt(new Date().toLocaleTimeString());
    setLoading(false);
  }, [clearSessionState, isAuthenticated]);

  useEffect(() => {
    if (open) {
      setCustomExpanded(false);
      setCustomFeedback(null);
      setShowKey(false);
      checkConnections();
    }
  }, [open, checkConnections]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSaveCustomKey = async () => {
    const trimmed = customApiKey.trim();
    if (!trimmed) {
      setCustomFeedback({
        type: "error",
        message: "Enter a Gemini API key before saving.",
      });
      return;
    }

    setCustomSaving(true);
    setCustomFeedback(null);
    try {
      const res = await avenourApi.saveCustomGeminiConfig(trimmed);
      setCustomApiKey("");
      setShowKey(false);
      setStatusData((prev) => ({
        ...(prev || {}),
        backend_connected: true,
        gemini_configured: res.gemini_configured,
        gemini_connected: res.gemini_connected,
        gemini_model: res.gemini_model,
        gemini_source: res.gemini_source,
        has_custom_gemini_key: res.has_custom_gemini_key,
        gemini_error: res.gemini_error,
      }));
      setCheckedAt(new Date().toLocaleTimeString());
      setCustomFeedback({
        type: "success",
        message:
          res.message || "Custom Gemini API key validated and saved securely.",
      });
    } catch (err) {
      setCustomFeedback({
        type: "error",
        message: extractApiError(
          err,
          "Failed to validate and save custom Gemini API key."
        ),
      });
    } finally {
      setCustomSaving(false);
    }
  };

  const handleTestCustomKey = async () => {
    setCustomTesting(true);
    setCustomFeedback(null);
    try {
      const candidate = customApiKey.trim() || null;
      const res = await avenourApi.testCustomGeminiConfig(candidate);
      if (!candidate) {
        setStatusData((prev) => ({
          ...(prev || {}),
          backend_connected: true,
          gemini_configured: res.gemini_configured,
          gemini_connected: res.gemini_connected,
          gemini_model: res.gemini_model,
          gemini_source: res.gemini_source,
          has_custom_gemini_key: res.has_custom_gemini_key,
          gemini_error: res.gemini_error,
        }));
      }
      setCustomFeedback({
        type: res.gemini_connected ? "success" : "error",
        message: res.gemini_connected
          ? `Connection verified using ${res.gemini_source} (${res.gemini_model}).`
          : res.gemini_error || "Gemini API connection test failed.",
      });
    } catch (err) {
      setCustomFeedback({
        type: "error",
        message: extractApiError(err, "Unable to test Gemini API connection."),
      });
    } finally {
      setCustomTesting(false);
    }
  };

  const handleClearCustomKey = async () => {
    setCustomClearing(true);
    setCustomFeedback(null);
    try {
      const res = await avenourApi.clearCustomGeminiConfig();
      setCustomApiKey("");
      setShowKey(false);
      setStatusData((prev) => ({
        ...(prev || {}),
        backend_connected: true,
        gemini_configured: res.gemini_configured,
        gemini_connected: res.gemini_connected,
        gemini_model: res.gemini_model,
        gemini_source: res.gemini_source,
        has_custom_gemini_key: res.has_custom_gemini_key,
        gemini_error: res.gemini_error,
      }));
      setCheckedAt(new Date().toLocaleTimeString());
      setCustomFeedback({
        type: "success",
        message:
          res.message ||
          "Custom API key cleared. Using backend environment fallback if configured.",
      });
    } catch (err) {
      setCustomFeedback({
        type: "error",
        message: extractApiError(err, "Failed to clear custom Gemini API key."),
      });
    } finally {
      setCustomClearing(false);
    }
  };

  if (!open) return null;

  const backendConnected =
    Boolean(statusData?.backend_connected) && !backendError;
  const geminiConfigured = Boolean(statusData?.gemini_configured);
  const geminiConnected =
    backendConnected && Boolean(statusData?.gemini_connected);
  const activeModel = statusData?.gemini_model;
  const activeSource = statusData?.gemini_source || "Not Configured";
  const hasCustomKey = Boolean(statusData?.has_custom_gemini_key);
  const geminiError = statusData?.gemini_error;
  const customBusy = customSaving || customTesting || customClearing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/50 p-4 pt-16 sm:pr-8 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="connection-status-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-slate-700/90 bg-charcoal-900/95 p-5 shadow-2xl backdrop-blur-xl space-y-4"
      >
        {/* Pinned Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
              <FiServer className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="connection-status-title"
                className="text-sm font-semibold text-white"
              >
                System Connection Status
              </h3>
              <p className="text-[11px] text-slate-400">
                {checkedAt
                  ? `Last verified at ${checkedAt}`
                  : "Live API & AI diagnostics"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close status panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-charcoal-800 hover:text-slate-100"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-xl border border-slate-800 bg-charcoal-950/70 py-8 text-xs text-cyan-300">
              <FiLoader className="h-4 w-4 animate-spin" />
              <span>Checking backend, Gemini AI, and session status...</span>
            </div>
          ) : (
            <>
              {/* 1. Backend API Status */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FiServer className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Backend API Status</span>
                </div>
                <StatusBadge
                  ok={backendConnected}
                  trueLabel="Connected"
                  falseLabel="Disconnected"
                />
              </div>

              {/* 2. Gemini AI Status */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FiCpu className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Gemini AI Status</span>
                </div>
                <StatusBadge
                  ok={geminiConnected}
                  trueLabel="Connected"
                  falseLabel="Not Connected"
                />
              </div>

              {/* 3. Active Gemini Model */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FiCpu className="h-3.5 w-3.5 text-slate-400" />
                  <span>Active Gemini Model</span>
                </div>
                <span className="rounded-lg border border-slate-700 bg-charcoal-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                  {backendConnected ? activeModel || "Not set" : "Unavailable"}
                </span>
              </div>

              {/* 4. Gemini API Configuration */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FiKey className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Gemini API Configuration</span>
                </div>
                <StatusBadge
                  ok={backendConnected && geminiConfigured}
                  trueLabel="Configured"
                  falseLabel="Missing"
                />
              </div>

              {/* 5. Custom Gemini API Configuration (Expandable, Collapsed by Default) */}
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/75 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCustomExpanded((prev) => !prev)}
                  aria-expanded={customExpanded}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-charcoal-900/70 transition"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
                    <FiKey className="h-3.5 w-3.5 shrink-0" />
                    <span>Custom Gemini API Configuration</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-slate-700 bg-charcoal-900 px-2 py-0.5 text-[10px] text-slate-300">
                      {hasCustomKey ? "Custom Active" : "Optional"}
                    </span>
                    {customExpanded ? (
                      <FiChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <FiChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {customExpanded && (
                  <div className="border-t border-slate-800 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400">
                        Active Source:{" "}
                        <strong className="text-slate-200">
                          {backendConnected ? activeSource : "Unavailable"}
                        </strong>
                      </span>
                      <span className="text-slate-400">
                        Status:{" "}
                        <strong
                          className={
                            geminiConfigured ? "text-cyan-300" : "text-red-300"
                          }
                        >
                          {geminiConfigured ? "Configured" : "Not Configured"}
                        </strong>
                      </span>
                    </div>

                    {!authVerified || !backendConnected ? (
                      <p className="text-[11px] text-amber-200">
                        {!backendConnected
                          ? "Connect the FastAPI backend to manage custom API keys."
                          : "Sign in to configure a personal custom Gemini API key."}
                      </p>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="custom-gemini-key-input"
                            className="mb-1 block text-[11px] text-slate-400"
                          >
                            Gemini API Key
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id="custom-gemini-key-input"
                              type={showKey ? "text" : "password"}
                              autoComplete="off"
                              spellCheck={false}
                              value={customApiKey}
                              onChange={(e) => setCustomApiKey(e.target.value)}
                              placeholder={
                                hasCustomKey
                                  ? "Enter new key to replace saved custom key"
                                  : "Paste your Google Gemini API key"
                              }
                              disabled={customBusy}
                              className="input-field py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey((s) => !s)}
                              aria-label={
                                showKey ? "Hide API key" : "Show API key"
                              }
                              title={showKey ? "Hide key" : "Show key"}
                              className="rounded-xl border border-slate-800 bg-charcoal-900 p-2 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
                            >
                              {showKey ? (
                                <FiEyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <FiEye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleSaveCustomKey}
                            disabled={customBusy || !customApiKey.trim()}
                            className="btn-primary py-1.5 px-3 text-[11px]"
                          >
                            {customSaving ? (
                              <FiLoader className="h-3 w-3 animate-spin" />
                            ) : (
                              <FiSave className="h-3 w-3" />
                            )}
                            {customSaving
                              ? "Validating..."
                              : "Save API Configuration"}
                          </button>

                          <button
                            type="button"
                            onClick={handleTestCustomKey}
                            disabled={customBusy}
                            className="btn-secondary py-1.5 px-3 text-[11px]"
                          >
                            {customTesting ? (
                              <FiLoader className="h-3 w-3 animate-spin" />
                            ) : (
                              <FiZap className="h-3 w-3 text-cyan-400" />
                            )}
                            {customTesting ? "Testing..." : "Test Connection"}
                          </button>

                          {hasCustomKey && (
                            <button
                              type="button"
                              onClick={handleClearCustomKey}
                              disabled={customBusy}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                            >
                              <FiTrash2 className="h-3 w-3" />
                              {customClearing
                                ? "Clearing..."
                                : "Clear Custom API Key"}
                            </button>
                          )}
                        </div>
                      </>
                    )}

                    {customFeedback && (
                      <div
                        className={`flex items-start gap-2 rounded-lg border p-2.5 text-[11px] ${
                          customFeedback.type === "success"
                            ? "border-cyan-500/35 bg-cyan-950/25 text-cyan-200"
                            : "border-red-500/40 bg-red-950/30 text-red-200"
                        }`}
                      >
                        {customFeedback.type === "success" ? (
                          <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                        ) : (
                          <FiAlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                        )}
                        <span>{customFeedback.message}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 6. User Authentication */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <FiShield className="h-3.5 w-3.5 text-cyan-400" />
                  <span>User Authentication</span>
                </div>
                <StatusBadge
                  ok={authVerified}
                  trueLabel="Authenticated"
                  falseLabel="Not Authenticated"
                />
              </div>

              {/* 7. Backend & Gemini Connection Error Messages */}
              {backendError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                  <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{backendError}</span>
                </div>
              )}

              {!backendError && geminiError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-200">
                  <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{geminiError}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* 8. Pinned Footer: Privacy Note & Refresh Status */}
        <div className="flex shrink-0 items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] text-slate-500">
            API keys remain private on backend
          </span>
          <button
            type="button"
            onClick={checkConnections}
            disabled={loading}
            className="btn-secondary py-1.5 px-3 text-xs border-cyan-500/40 text-cyan-300 hover:text-white"
          >
            <FiRefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh Status
          </button>
        </div>
      </div>
    </div>
  );
}
