import { useEffect, useState } from "react";
import {
  FiActivity,
  FiArrowRight,
  FiCalendar,
  FiClock,
  FiCpu,
  FiDroplet,
  FiGitBranch,
  FiMoon,
  FiPlusCircle,
  FiTrendingUp,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { HumanBodySvg } from "../features/digital-twin/HumanBodySvg";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
} from "../utils/formatters";

export function DashboardPage() {
  const { userId, refreshTick } = useAvenour();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [periodDays, setPeriodDays] = useState(7);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { days: periodDays };
      if (selectedDate) params.selected_date = selectedDate;
      const data = await avenourApi.getDashboard(params);
      setDashboard(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load dashboard summary."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [userId, selectedDate, periodDays, refreshTick]);

  if (loading) return <LoadingState message="Loading your AVENOUR dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const profile = dashboard?.profile;
  const userName = profile?.personal_info?.name || "Guest User";
  const hasRecords = dashboard?.has_records;
  const summary = dashboard?.period_summary || {};
  const recentRecords = dashboard?.recent_records || [];
  const systemsOverview = dashboard?.body_systems_overview || [];
  const evolutionSummary = dashboard?.evolution_summary || {};
  const latestImpact = dashboard?.latest_impact_summary;

  return (
    <div className="space-y-6">
      {/* Welcome & Filter Header */}
      <section className="glass-panel relative overflow-hidden p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <FiCpu className="h-3.5 w-3.5" />
              Human Digital Twin Overview
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome back, {userName}
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              {profile?.body_baseline?.personal_goal
                ? `Active goal: ${profile.body_baseline.personal_goal}`
                : "Connect your daily habits and body baseline to explore personalized educational insights."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-charcoal-950/80 px-3 py-2">
              <FiCalendar className="h-4 w-4 text-cyan-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Filter dashboard by date"
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
              />
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate("")}
                  className="text-[11px] text-cyan-400 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {!selectedDate && (
              <select
                value={periodDays}
                onChange={(e) => setPeriodDays(Number(e.target.value))}
                aria-label="Select summary period"
                className="rounded-xl border border-slate-800 bg-charcoal-950/80 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value={7}>Last 7 logged days</option>
                <option value={14}>Last 14 logged days</option>
                <option value={30}>Last 30 logged days</option>
              </select>
            )}

            <Link to="/lifestyle" className="btn-primary">
              <FiPlusCircle className="h-4 w-4" />
              Log Today
            </Link>
          </div>
        </div>
      </section>

      {/* Empty State if no lifestyle records yet */}
      {!hasRecords ? (
        <EmptyState
          icon={FiCalendar}
          title="No Lifestyle Records Logged Yet"
          description="AVENOUR never fabricates health metrics or scores. Start by logging your nutrition, movement, sitting time, sleep, or mental wellness in Lifestyle Integration to activate your Digital Twin insights."
          actionLabel="Go to Lifestyle Integration"
          actionTo="/lifestyle"
        />
      ) : (
        <>
          {/* Lifestyle Summary Metric Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Average Steps</span>
                <FiActivity className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_steps, "steps", 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Across {summary.days_logged || 0} day(s) in selection
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Average Sleep</span>
                <FiMoon className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_sleep_hours, "hrs", 1)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Self-reported nightly duration
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Average Sitting</span>
                <FiClock className="h-4 w-4 text-red-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMinutesToHours(summary.avg_sitting_minutes)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Daily seated duration
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Hydration & Stress</span>
                <FiDroplet className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_water_ml, "ml", 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Stress level:{" "}
                {summary.avg_stress_level !== null &&
                summary.avg_stress_level !== undefined
                  ? `${summary.avg_stress_level}/10`
                  : "Unavailable"}
              </p>
            </div>
          </section>

          {/* Twin Preview + Body Systems Overview */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-panel p-6 lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Human Digital Twin Preview
                  </h3>
                  <p className="text-xs text-slate-400">
                    Interactive educational body model
                  </p>
                </div>
                <Link
                  to="/digital-twin"
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Open Twin
                  <FiArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <HumanBodySvg compact />

              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3 text-xs text-slate-400">
                Logged data connected across{" "}
                <span className="font-semibold text-slate-200">
                  {dashboard?.total_records_count || 0}
                </span>{" "}
                saved day(s). Does not directly measure internal organs.
              </div>
            </div>

            <div className="glass-panel p-6 lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Body Systems Overview
                  </h3>
                  <p className="text-xs text-slate-400">
                    Connection status from your logged lifestyle factors
                  </p>
                </div>
                <Link
                  to="/body-systems"
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Explore Systems
                  <FiArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {systemsOverview.map((sys) => (
                  <Link
                    key={sys.id}
                    to="/body-systems"
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 p-3.5 hover:border-cyan-500/40 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                          sys.accent === "red"
                            ? "border-red-500/30 bg-red-500/10 text-red-400"
                            : "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                        }`}
                      >
                        <SystemIcon systemId={sys.id} className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-100">
                          {sys.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {sys.has_logged_factors
                            ? "Relevant logs available"
                            : "No logs in selected period"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        sys.has_logged_factors ? "bg-cyan-400" : "bg-slate-600"
                      }`}
                    />
                  </Link>
                ))}
              </div>

              {/* Quick Navigation Bar */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2 border-t border-slate-800/80">
                <Link
                  to="/body-impact"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>Run Body Impact</span>
                  <FiActivity className="h-4 w-4 text-red-400" />
                </Link>
                <Link
                  to="/cause-effect"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>Cause & Effect</span>
                  <FiGitBranch className="h-4 w-4 text-cyan-400" />
                </Link>
                <Link
                  to="/evolution"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>Body Evolution</span>
                  <FiTrendingUp className="h-4 w-4 text-cyan-400" />
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Records + Impact & Evolution Summaries */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-panel p-6 lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Recent Lifestyle Records
                </h3>
                <Link
                  to="/lifestyle"
                  className="text-xs font-medium text-cyan-400 hover:underline"
                >
                  Manage All
                </Link>
              </div>
              <div className="space-y-3">
                {recentRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-charcoal-950/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {rec.date}
                      </p>
                      <p className="text-xs text-slate-400">
                        {rec.nutrition?.length || 0} meal(s) |{" "}
                        {rec.physical_activities?.length || 0} activity session(s)
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                      <span>
                        Steps:{" "}
                        <strong className="text-white">
                          {formatMetric(rec.movement?.steps, "", 0)}
                        </strong>
                      </span>
                      <span>
                        Sleep:{" "}
                        <strong className="text-white">
                          {formatMetric(rec.sleep?.sleep_duration_hours, "hrs")}
                        </strong>
                      </span>
                      <span>
                        Sitting:{" "}
                        <strong className="text-white">
                          {formatMinutesToHours(
                            rec.sitting?.sitting_duration_minutes
                          )}
                        </strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              {/* Impact Summary */}
              <div className="glass-panel p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    Body Impact Insights
                  </h3>
                  <Link
                    to="/body-impact"
                    className="text-xs font-medium text-cyan-400 hover:underline"
                  >
                    Analyze
                  </Link>
                </div>
                {latestImpact ? (
                  <div className="space-y-2 text-xs text-slate-300">
                    <p className="text-slate-400">
                      Last analysis covered {latestImpact.records_analyzed} day(s).
                    </p>
                    {latestImpact.positive_habits?.slice(0, 2).map((item) => (
                      <p
                        key={item}
                        className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-cyan-200"
                      >
                        {item}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    No Body Impact Analysis run yet. Run an analysis to connect
                    your logged habits with physiological education.
                  </p>
                )}
              </div>

              {/* Evolution Summary */}
              <div className="glass-panel p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    Body Evolution Summary
                  </h3>
                  <Link
                    to="/evolution"
                    className="text-xs font-medium text-cyan-400 hover:underline"
                  >
                    View Trends
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                    <p className="text-slate-400">Days Tracked</p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {evolutionSummary.lifestyle_days_logged || 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                    <p className="text-slate-400">Saved Weight</p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {formatMetric(
                        evolutionSummary.latest_weight,
                        formatWeightUnit(evolutionSummary.measurement_units)
                      )}
                    </p>
                  </div>
                </div>
                {evolutionSummary.earliest_date && (
                  <p className="text-xs text-slate-400">
                    History span: {evolutionSummary.earliest_date} to{" "}
                    {evolutionSummary.latest_date}
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
