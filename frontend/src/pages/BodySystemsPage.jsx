import { useEffect, useState } from "react";
import { FiBookOpen, FiInfo, FiMapPin } from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import { formatLabel, formatMinutesToHours } from "../utils/formatters";

export function BodySystemsPage() {
  useDocumentTitle("Body Systems");
  const { refreshTick } = useAvenour();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState("cardiovascular");

  const loadSystems = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await avenourApi.getBodySystems();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to load body systems information."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSystems();
  }, [refreshTick]);

  if (loading) return <LoadingState message="Loading physiological body systems..." />;
  if (error) return <ErrorState message={error} onRetry={loadSystems} />;

  const systems = data?.systems || [];
  const regions = data?.regions || [];
  const selected = systems.find((s) => s.id === activeId) || systems[0];

  const regionNameMap = Object.fromEntries(regions.map((r) => [r.id, r.name]));

  return (
    <div className="space-y-6">
      <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <p className="text-xs leading-relaxed text-slate-300">
          {data?.disclaimer} General physiological education is kept distinct
          from your personal saved records and does not constitute a medical
          diagnosis.
        </p>
      </div>

      {/* 8 System Cards Selector */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {systems.map((sys) => {
          const isSelected = sys.id === selected?.id;
          return (
            <button
              key={sys.id}
              type="button"
              onClick={() => setActiveId(sys.id)}
              className={`glass-panel p-4 text-left transition-all ${
                isSelected
                  ? sys.accent === "red"
                    ? "border-red-400/70 bg-red-500/10 shadow-glowRed"
                    : "border-cyan-400/70 bg-cyan-500/10 shadow-glowCyan"
                  : "hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    sys.accent === "red"
                      ? "border-red-500/40 bg-red-500/15 text-red-400"
                      : "border-cyan-500/40 bg-cyan-500/15 text-cyan-400"
                  }`}
                >
                  <SystemIcon systemId={sys.id} className="h-4 w-4" />
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    sys.saved_lifestyle_data?.available
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {sys.saved_lifestyle_data?.available
                    ? "Logs linked"
                    : "No logs"}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-white">
                {sys.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {sys.basic_function}
              </p>
            </button>
          );
        })}
      </div>

      {/* Detailed View */}
      {selected && (
        <div className="glass-panel p-6 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                  selected.accent === "red"
                    ? "border-red-500/40 bg-red-500/15 text-red-400"
                    : "border-cyan-500/40 bg-cyan-500/15 text-cyan-400"
                }`}
              >
                <SystemIcon systemId={selected.id} className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">{selected.name}</h3>
                <p className="text-xs text-slate-400">
                  General Physiological Education & Personal Lifestyle Context
                </p>
              </div>
            </div>
            <Link to="/digital-twin" className="btn-secondary text-xs">
              Inspect on 3D Digital Twin
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Basic Function (General Physiology)
                </h4>
                <p className="text-sm leading-relaxed text-slate-200">
                  {selected.basic_function}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 space-y-2">
                <div className="flex items-center gap-2 text-cyan-400">
                  <FiBookOpen className="h-4 w-4" />
                  <h4 className="text-xs font-semibold uppercase tracking-wider">
                    Educational Explanation
                  </h4>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  {selected.educational_explanation}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-red-400">
                  Related Lifestyle Factors
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {selected.related_lifestyle_factors.map((factor) => (
                    <li key={factor} className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-cyan-400">
                  <FiMapPin className="h-4 w-4" />
                  <h4 className="text-xs font-semibold uppercase tracking-wider">
                    Related Anatomical Regions
                  </h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.related_body_regions.map((regId) => (
                    <span
                      key={regId}
                      className="rounded-lg border border-slate-700 bg-charcoal-800 px-3 py-1 text-xs text-slate-200"
                    >
                      {regionNameMap[regId] || formatLabel(regId)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm font-semibold text-white">
                Your Personal Saved Lifestyle Context
              </h4>
              <Link to="/lifestyle" className="text-xs text-cyan-400 hover:underline">
                Update Lifestyle Logs
              </Link>
            </div>
            {selected.saved_lifestyle_data?.available ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(selected.saved_lifestyle_data.metrics || {}).map(
                  ([key, val]) => {
                    let displayVal = "Unavailable";
                    if (Array.isArray(val)) {
                      displayVal = val.length ? val.join(", ") : "Unavailable";
                    } else if (key.includes("sitting")) {
                      displayVal = formatMinutesToHours(val);
                    } else if (val !== null && val !== undefined) {
                      displayVal = String(val);
                    }
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-slate-800 bg-charcoal-900 p-3"
                      >
                        <p className="text-[11px] text-slate-400">
                          {formatLabel(key)}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-100">
                          {displayVal}
                        </p>
                      </div>
                    );
                  }
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Insufficient saved lifestyle data for this system yet. Log your
                habits in Lifestyle Integration to view personalized context.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
