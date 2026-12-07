import { useEffect, useState } from "react";
import {
  FiActivity,
  FiArrowRight,
  FiCalendar,
  FiCoffee,
  FiCpu,
  FiDroplet,
  FiMessageSquare,
  FiMoon,
  FiPlusCircle,
  FiRefreshCw,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { TrendChart } from "../components/common/TrendChart";
import { useAvenour } from "../context/AvenourContext";
import { HumanDigitalTwin3D } from "../features/digital-twin/HumanDigitalTwin3D";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatLabel,
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
} from "../utils/formatters";

export function DashboardPage() {
  useDocumentTitle("Dashboard");
  const { user, refreshTick } = useAvenour();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [periodDays, setPeriodDays] = useState(7);
  const [aiLoading, setAiLoading] = useState(false);

  const loadDashboard = async (withAi = false) => {
    if (withAi) {
      setAiLoading(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const params = { days: periodDays, include_ai: withAi };
      if (selectedDate) params.selected_date = selectedDate;
      const data = await avenourApi.getDashboard(params);
      setDashboard(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load dashboard summary."));
    } finally {
      setLoading(false);
      setAiLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(false);
  }, [selectedDate, periodDays, refreshTick]);

  if (loading) return <LoadingState message="Loading your AVENOUR dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={() => loadDashboard(false)} />;

  const profile = dashboard?.profile;
  const userName =
    profile?.personal_info?.name || user?.full_name || "Avenour Member";
  const hasRecords = dashboard?.has_records;
  const summary = dashboard?.period_summary || {};
  const recentRecords = dashboard?.recent_records || [];
  const systemsOverview = dashboard?.body_systems_overview || [];
  const profileSummary = dashboard?.evolution_summary || {};
  const dailyTrends = dashboard?.daily_trends || [];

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
              Log Lifestyle
            </Link>
          </div>
        </div>
      </section>

      {!hasRecords ? (
        <EmptyState
          icon={FiCalendar}
          title="No Lifestyle Records Logged Yet"
          description="AVENOUR never displays sample or fabricated metrics. Start by logging your nutrition, activity, sleep, hydration, or wellness habits in Lifestyle Integration to activate your Digital Twin dashboard."
          actionLabel="Go to Lifestyle Integration"
          actionTo="/lifestyle"
        />
      ) : (
        <>
          {/* Summary Metric Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Nutrition Overview</span>
                <FiCoffee className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_calories, "kcal", 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {summary.total_meals_logged || 0} meal(s) | Protein:{" "}
                {formatMetric(summary.avg_protein_g, "g")}
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Activity & Movement</span>
                <FiActivity className="h-4 w-4 text-red-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_steps, "steps", 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {summary.total_activity_sessions || 0} session(s) | Sitting:{" "}
                {formatMinutesToHours(summary.avg_sitting_minutes)}
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Sleep & Recovery</span>
                <FiMoon className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_sleep_hours, "hrs")}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Stress:{" "}
                {summary.avg_stress_level !== null &&
                summary.avg_stress_level !== undefined
                  ? `${summary.avg_stress_level}/10`
                  : "Unavailable"}
              </p>
            </div>

            <div className="glass-panel-hover p-5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium">Hydration & Weight</span>
                <FiDroplet className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMetric(summary.avg_water_ml, "ml", 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Saved weight:{" "}
                {formatMetric(
                  profileSummary.latest_weight,
                  formatWeightUnit(profileSummary.measurement_units)
                )}
              </p>
            </div>
          </section>

          {/* 3D Twin Preview + Body Systems Overview */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-panel p-6 lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    3D Human Digital Twin
                  </h3>
                  <p className="text-xs text-slate-400">
                    Interactive anatomical model
                  </p>
                </div>
                <Link
                  to="/digital-twin"
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Open 3D Twin
                  <FiArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <HumanDigitalTwin3D compact />

              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3 text-xs text-slate-400">
                Connected across{" "}
                <strong className="text-slate-200">
                  {dashboard?.total_records_count || 0}
                </strong>{" "}
                saved lifestyle record(s). Visual approximation only.
              </div>
            </div>

            <div className="glass-panel p-6 lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Body Systems Overview
                  </h3>
                  <p className="text-xs text-slate-400">
                    Real lifestyle log connectivity across 8 systems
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

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {systemsOverview.map((sys) => (
                  <Link
                    key={sys.id}
                    to="/body-systems"
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-950/70 p-3 hover:border-cyan-500/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          sys.accent === "red"
                            ? "border-red-500/30 bg-red-500/10 text-red-400"
                            : "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                        }`}
                      >
                        <SystemIcon systemId={sys.id} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-100">
                          {sys.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {sys.has_logged_factors
                            ? "Logged factors linked"
                            : "No logs in period"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        sys.has_logged_factors ? "bg-cyan-400" : "bg-slate-600"
                      }`}
                    />
                  </Link>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2 border-t border-slate-800/80">
                <Link
                  to="/lifestyle"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>Lifestyle Integration</span>
                  <FiCalendar className="h-4 w-4 text-cyan-400" />
                </Link>
                <Link
                  to="/digital-twin"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>3D Digital Twin</span>
                  <FiCpu className="h-4 w-4 text-red-400" />
                </Link>
                <Link
                  to="/ai-assistant"
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-charcoal-850 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <span>AI Assistant</span>
                  <FiMessageSquare className="h-4 w-4 text-cyan-400" />
                </Link>
              </div>
            </div>
          </section>

          {/* Daily / Weekly Trends */}
          {dailyTrends.length > 0 && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <TrendChart
                title="Period Steps Trend"
                unit="steps"
                color="#22d3ee"
                points={dailyTrends.map((d) => ({
                  label: d.date,
                  value: d.steps,
                }))}
              />
              <TrendChart
                title="Period Sleep Trend"
                unit="hrs"
                color="#fb7185"
                points={dailyTrends.map((d) => ({
                  label: d.date,
                  value: d.sleep_hours,
                }))}
              />
            </section>
          )}

          {/* Recent Records + AI Insights */}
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
              <div className="space-y-2.5">
                {recentRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-charcoal-950/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-cyan-300 mr-2">
                        {formatLabel(rec.category)}
                      </span>
                      <span className="text-xs font-medium text-slate-200">
                        {rec.recorded_at?.replace("T", " ")}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate max-w-md">
                      {Object.entries(rec.values || {})
                        .filter(
                          ([k, v]) =>
                            k !== "nutrition_source" &&
                            v !== null &&
                            v !== undefined &&
                            v !== ""
                        )
                        .slice(0, 3)
                        .map(([k, v]) => `${formatLabel(k)}: ${v}`)
                        .join(" | ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              {/* Gemini AI Dashboard Insight */}
              <div className="glass-panel p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FiCpu className="h-4 w-4 text-cyan-400" />
                    <h3 className="text-base font-semibold text-white">
                      AI Insight (Actual Data)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadDashboard(true)}
                    disabled={aiLoading}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <FiRefreshCw
                      className={`h-3.5 w-3.5 ${aiLoading ? "animate-spin" : ""}`}
                    />
                    {aiLoading ? "Generating..." : "Generate AI Insight"}
                  </button>
                </div>

                {dashboard?.ai_dashboard_insight ? (
                  <p className="text-xs leading-relaxed text-slate-200">
                    {dashboard.ai_dashboard_insight}
                  </p>
                ) : dashboard?.ai_dashboard_error ? (
                  <p className="text-xs text-red-300">
                    {dashboard.ai_dashboard_error}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Click &quot;Generate AI Insight&quot; to ask Gemini for a
                    concise educational interpretation of your logged period.
                  </p>
                )}
              </div>

              {/* Body Measurements & Tracking Summary */}
              <div className="glass-panel p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    Measurements & Progress
                  </h3>
                  <Link
                    to="/profile"
                    className="text-xs font-medium text-cyan-400 hover:underline"
                  >
                    Update Profile
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                    <p className="text-slate-400">Days Tracked</p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {profileSummary.lifestyle_days_logged || 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                    <p className="text-slate-400">Measurements</p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {profileSummary.measurement_points_count || 0}
                    </p>
                  </div>
                </div>
                {profileSummary.earliest_date && (
                  <p className="text-xs text-slate-400">
                    Recorded span: {profileSummary.earliest_date} to{" "}
                    {profileSummary.latest_date}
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
