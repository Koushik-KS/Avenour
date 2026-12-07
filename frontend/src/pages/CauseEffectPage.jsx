import { useEffect, useState } from "react";
import { FiArrowDown, FiArrowRight, FiGitBranch, FiInfo } from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import { formatMinutesToHours } from "../utils/formatters";

export function CauseEffectPage() {
  useDocumentTitle("Cause & Effect");
  const { refreshTick } = useAvenour();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedChainId, setSelectedChainId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await avenourApi.getCauseEffect();
      setData(res);
      if (res?.chains?.length && !selectedChainId) {
        setSelectedChainId(res.chains[0].id);
      }
    } catch (err) {
      setError(extractApiError(err, "Failed to load Cause & Effect insights."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTick]);

  if (loading) return <LoadingState message="Mapping cause-and-effect pathways..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const chains = data?.chains || [];
  const activeChain =
    chains.find((c) => c.id === selectedChainId) || chains[0];

  const formatObserved = (chain) => {
    if (!chain?.has_user_data) return "Not yet logged";
    const val = chain.user_observed_value;
    switch (chain.metric_key) {
      case "avg_sleep_hours":
        return `${val} hrs/night avg`;
      case "avg_active_minutes":
        return `${val} active min/day avg`;
      case "avg_sitting_minutes":
        return `${formatMinutesToHours(val)}/day avg`;
      case "avg_protein_g":
        return `${val} g/day avg`;
      case "avg_water_ml":
        return `${Math.round(val)} ml/day avg`;
      case "avg_stress_level":
        return `${val}/10 avg`;
      case "avg_steps":
        return `${Math.round(val).toLocaleString()} steps/day avg`;
      default:
        return String(val);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <p className="text-xs leading-relaxed text-slate-300">
          {data?.scientific_notice}
        </p>
      </div>

      <div className="glass-panel p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FiGitBranch className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">
              Select a Lifestyle Factor to Inspect Its Pathway
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Personal data across {data?.days_logged || 0} logged day(s)
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {chains.map((chain) => {
            const active = chain.id === activeChain?.id;
            return (
              <button
                key={chain.id}
                type="button"
                onClick={() => setSelectedChainId(chain.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? "border-cyan-400/70 bg-cyan-500/15 text-cyan-200 shadow-glowCyan"
                    : "border-slate-800 bg-charcoal-950/70 text-slate-300 hover:border-slate-700"
                }`}
              >
                {chain.lifestyle_factor}
              </button>
            );
          })}
        </div>
      </div>

      {activeChain && (
        <div className="glass-panel p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-cyan-400">
                Educational Physiological Pathway
              </p>
              <h3 className="text-lg font-bold text-white">
                {activeChain.lifestyle_factor}
              </h3>
            </div>
            <div className="rounded-xl border border-slate-800 bg-charcoal-950/80 px-4 py-2 text-xs">
              <span className="text-slate-400 mr-2">Your Saved Context:</span>
              <span
                className={
                  activeChain.has_user_data
                    ? "font-semibold text-cyan-300"
                    : "text-slate-500"
                }
              >
                {formatObserved(activeChain)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-9 lg:items-stretch">
            <div className="lg:col-span-2 rounded-2xl border border-cyan-500/40 bg-cyan-500/10 p-4 flex flex-col justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                1. Lifestyle Factor
              </span>
              <p className="mt-2 text-sm font-semibold text-white">
                {activeChain.lifestyle_factor}
              </p>
            </div>

            <div className="flex items-center justify-center text-cyan-400">
              <FiArrowRight className="hidden h-5 w-5 lg:block" />
              <FiArrowDown className="h-5 w-5 lg:hidden" />
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-slate-700/80 bg-charcoal-950/80 p-4 flex flex-col justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                2. Physiological Mechanism
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {activeChain.physiological_process}
              </p>
            </div>

            <div className="flex items-center justify-center text-cyan-400">
              <FiArrowRight className="hidden h-5 w-5 lg:block" />
              <FiArrowDown className="h-5 w-5 lg:hidden" />
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 gap-3">
              <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-red-300">
                  3. Related Body System & Short-Term Effect
                </span>
                <div className="flex items-center gap-2">
                  <SystemIcon
                    systemId={activeChain.related_system_id}
                    className="h-4 w-4 text-red-400"
                  />
                  <p className="text-sm font-semibold text-white">
                    {activeChain.related_system_name}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {activeChain.possible_effect}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700/80 bg-charcoal-950/80 p-4 space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  4. Possible Long-Term Relationship
                </span>
                <p className="text-xs leading-relaxed text-slate-200">
                  {activeChain.long_term_relationship}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
            <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-cyan-300">
                Established General Evidence Scope
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                {activeChain.general_evidence_note}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-red-300">
                Personal Context Distinction
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                {activeChain.has_user_data ? (
                  <>
                    Your saved logs show{" "}
                    <strong className="text-white">
                      {formatObserved(activeChain)}
                    </strong>
                    . Observing a personal metric alongside a pathway does not
                    prove individual medical causation.
                  </>
                ) : (
                  <>
                    No saved data yet for this metric.{" "}
                    <Link
                      to="/lifestyle"
                      className="text-cyan-400 hover:underline"
                    >
                      Log records
                    </Link>{" "}
                    to compare your baseline with this pathway.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
