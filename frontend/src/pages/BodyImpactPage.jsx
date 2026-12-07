import { useEffect, useState } from "react";
import {
  FiActivity,
  FiAlertTriangle,
  FiCalendar,
  FiCheckCircle,
  FiCompass,
  FiCpu,
  FiInfo,
  FiRefreshCw,
} from "react-icons/fi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import { formatMetric, formatMinutesToHours } from "../utils/formatters";

export function BodyImpactPage() {
  useDocumentTitle("Body Impact");
  const { refreshTick } = useAvenour();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [includeAi, setIncludeAi] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const runAnalysis = async (aiEnabled = includeAi) => {
    setLoading(true);
    setError(null);
    try {
      const res = await avenourApi.analyzeBodyImpact({
        start_date: startDate || null,
        end_date: endDate || null,
        include_ai: aiEnabled,
      });
      setAnalysis(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to run Body Impact Analysis."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(includeAi);
  }, [refreshTick]);

  const handleApplyRange = (e) => {
    e.preventDefault();
    runAnalysis(includeAi);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleApplyRange}
        className="glass-panel p-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-end lg:gap-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-charcoal-950/70 px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAi}
              onChange={(e) => setIncludeAi(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Include Gemini AI Interpretation</span>
          </label>
        </div>

        <div className="flex items-center gap-2.5">
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="btn-secondary text-xs"
            >
              Reset Range
            </button>
          )}
          <button type="submit" disabled={loading} className="btn-primary text-xs">
            <FiRefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Analyze Lifestyle Impact
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingState message="Analyzing your saved lifestyle records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => runAnalysis(includeAi)} />
      ) : !analysis?.has_sufficient_data ? (
        <EmptyState
          icon={FiCalendar}
          title="No Saved Records in Selected Range"
          description="Log lifestyle records in Lifestyle Integration or adjust your date range to run a Body Impact Analysis."
          actionLabel="Go to Lifestyle Integration"
          actionTo="/lifestyle"
        />
      ) : (
        <>
          <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
            <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
            <p className="text-xs leading-relaxed text-slate-300">
              {analysis.disclaimer}
            </p>
          </div>

          <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Records / Days</p>
              <p className="mt-1 text-lg font-bold text-white">
                {analysis.records_analyzed} / {analysis.days_analyzed}d
              </p>
            </div>
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Avg Steps</p>
              <p className="mt-1 text-lg font-bold text-white">
                {formatMetric(analysis.summary_metrics?.avg_steps, "", 0)}
              </p>
            </div>
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Avg Sleep</p>
              <p className="mt-1 text-lg font-bold text-white">
                {formatMetric(analysis.summary_metrics?.avg_sleep_hours, "hrs")}
              </p>
            </div>
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Avg Sitting</p>
              <p className="mt-1 text-lg font-bold text-white">
                {formatMinutesToHours(
                  analysis.summary_metrics?.avg_sitting_minutes
                )}
              </p>
            </div>
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Avg Hydration</p>
              <p className="mt-1 text-lg font-bold text-white">
                {formatMetric(analysis.summary_metrics?.avg_water_ml, "ml", 0)}
              </p>
            </div>
            <div className="glass-panel p-4">
              <p className="text-[11px] text-slate-400">Avg Stress</p>
              <p className="mt-1 text-lg font-bold text-white">
                {analysis.summary_metrics?.avg_stress_level !== null &&
                analysis.summary_metrics?.avg_stress_level !== undefined
                  ? `${analysis.summary_metrics.avg_stress_level}/10`
                  : "Unavailable"}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="glass-panel p-5 space-y-3 border-cyan-500/25">
              <div className="flex items-center gap-2 text-cyan-300">
                <FiCheckCircle className="h-4 w-4" />
                <h3 className="text-sm font-semibold">Positive Habits</h3>
              </div>
              <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
                {analysis.positive_habits.map((item) => (
                  <li
                    key={item}
                    className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel p-5 space-y-3 border-red-500/25">
              <div className="flex items-center gap-2 text-red-400">
                <FiAlertTriangle className="h-4 w-4" />
                <h3 className="text-sm font-semibold">Areas for Improvement</h3>
              </div>
              {analysis.areas_for_improvement.length > 0 ? (
                <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
                  {analysis.areas_for_improvement.map((item) => (
                    <li
                      key={item}
                      className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">
                  No major friction areas flagged in logged records.
                </p>
              )}
            </div>

            <div className="glass-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-cyan-300">
                <FiCompass className="h-4 w-4" />
                <h3 className="text-sm font-semibold">
                  Practical Suggestions
                </h3>
              </div>
              <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
                {analysis.practical_suggestions.map((item) => (
                  <li
                    key={item}
                    className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Limitations & Missing Information */}
          {analysis.limitations_and_missing_data?.length > 0 && (
            <section className="glass-panel p-5 space-y-2.5 border-amber-500/25">
              <h3 className="text-sm font-semibold text-amber-200">
                Limitations & Missing Information
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-300">
                {analysis.limitations_and_missing_data.map((lim) => (
                  <li
                    key={lim}
                    className="rounded-lg border border-slate-800 bg-charcoal-950/60 px-3 py-2"
                  >
                    {lim}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Gemini Contextual Interpretation */}
          {includeAi && (
            <section className="glass-panel p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <FiCpu className="h-5 w-5 text-cyan-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      AI Interpretation (Gemini)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Grounded in your logged records without fabricating
                      missing measurements
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-300">
                  AI Educational Output
                </span>
              </div>

              {analysis.ai_generated && analysis.ai_insights ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                  {analysis.ai_insights}
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-xs text-red-200">
                  <span>
                    {analysis.ai_error ||
                      "Gemini AI insights are currently unavailable."}
                  </span>
                  <button
                    type="button"
                    onClick={() => runAnalysis(true)}
                    className="btn-secondary shrink-0 text-xs"
                  >
                    <FiRefreshCw className="h-3.5 w-3.5" />
                    Retry AI Analysis
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Body System Connections */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <FiActivity className="h-4 w-4 text-cyan-400" />
              <h3 className="text-base font-semibold text-white">
                Body System Connections
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {analysis.system_impacts.map((card) => (
                <div key={card.system_id} className="glass-panel p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <SystemIcon
                        systemId={card.system_id}
                        className="h-5 w-5 text-cyan-400"
                      />
                      <h4 className="text-sm font-semibold text-white">
                        {card.system_name}
                      </h4>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                        card.data_status === "logged"
                          ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {card.data_status === "logged"
                        ? "Data available"
                        : "Unavailable"}
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-charcoal-950/60 p-3 text-xs">
                    <p className="font-semibold text-slate-300 mb-1">
                      General Physiological Role
                    </p>
                    <p className="text-slate-400">
                      {card.general_physiological_link}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-charcoal-950/60 p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-cyan-300">
                      Evidence from Your Records
                    </p>
                    <p className="text-slate-300">
                      {card.personalized_observation}
                    </p>
                    {card.observed_factors?.length > 0 && (
                      <ul className="space-y-1 pt-1 text-slate-400">
                        {card.observed_factors.map((f) => (
                          <li key={f} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
