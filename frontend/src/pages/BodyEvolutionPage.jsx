import { useEffect, useState } from "react";
import { FiCalendar, FiInfo, FiTrendingUp } from "react-icons/fi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { TrendChart } from "../features/evolution/TrendChart";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatHeightUnit,
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
} from "../utils/formatters";

export function BodyEvolutionPage() {
  const { userId, refreshTick } = useAvenour();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadEvolution = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { user_id: userId };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await avenourApi.getBodyEvolution(params);
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to load body evolution trends."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvolution();
  }, [userId, refreshTick]);

  const handleFilter = (e) => {
    e.preventDefault();
    loadEvolution();
  };

  const timeline = data?.timeline || [];
  const measurements = data?.body_measurements || {};
  const baseline = measurements.profile_baseline || {};
  const measurementHistory = measurements.history || [];
  const units = measurements.measurement_units || "metric";
  const comparison = data?.comparison;

  return (
    <div className="space-y-6">
      {/* Date Range Controls */}
      <form
        onSubmit={handleFilter}
        className="glass-panel p-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex flex-wrap items-end gap-4">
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
        </div>
        <div className="flex gap-2">
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="btn-secondary text-xs"
            >
              Clear
            </button>
          )}
          <button type="submit" className="btn-primary text-xs">
            <FiTrendingUp className="h-3.5 w-3.5" />
            Update Timeline
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingState message="Loading historical body evolution..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadEvolution} />
      ) : (
        <>
          <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
            <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
            <p className="text-xs leading-relaxed text-slate-300">
              {data?.disclaimer}
            </p>
          </div>

          {/* Available Profile Body Measurements */}
          <section className="glass-panel p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">
              Available Profile Body Measurements
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4">
                <p className="text-xs text-slate-400">Height</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {formatMetric(baseline.height, formatHeightUnit(units))}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4">
                <p className="text-xs text-slate-400">Current Weight</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {formatMetric(
                    baseline.current_weight,
                    formatWeightUnit(units)
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4">
                <p className="text-xs text-slate-400">Target Weight</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {formatMetric(
                    baseline.target_weight,
                    formatWeightUnit(units)
                  )}
                </p>
              </div>
            </div>

            {measurementHistory.length >= 2 && (
              <TrendChart
                title={`Recorded Weight History (${formatWeightUnit(units)})`}
                unit={formatWeightUnit(units)}
                color="#ef4444"
                points={measurementHistory.map((m) => ({
                  label: m.recorded_at.slice(0, 10),
                  value: m.weight,
                }))}
              />
            )}
          </section>

          {timeline.length === 0 ? (
            <EmptyState
              icon={FiCalendar}
              title="Insufficient Historical Lifestyle Data"
              description="No saved lifestyle records were found for this date range. Log multiple days in Lifestyle Integration to view real habit trends and before-and-after comparisons."
              actionLabel="Log Daily Lifestyle"
              actionTo="/lifestyle"
            />
          ) : (
            <>
              {/* Charts from Actual Saved Records */}
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <TrendChart
                  title="Daily Steps Trend"
                  unit="steps"
                  color="#22d3ee"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.steps,
                  }))}
                />
                <TrendChart
                  title="Sleep Duration Trend"
                  unit="hrs"
                  color="#06b6d4"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.sleep_hours,
                  }))}
                />
                <TrendChart
                  title="Sitting Duration Trend"
                  unit="min"
                  color="#ef4444"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.sitting_minutes,
                  }))}
                />
                <TrendChart
                  title="Self-Reported Stress Level (1-10)"
                  unit="/10"
                  color="#fb7185"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.stress_level,
                  }))}
                />
              </section>

              {/* Before-and-After Comparison */}
              {comparison ? (
                <section className="glass-panel p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Before & After Habit Comparison
                    </h3>
                    <p className="text-xs text-slate-400">
                      Comparing earlier half ({comparison.early_period}) vs.
                      recent half ({comparison.recent_period})
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        label: "Average Steps",
                        early: formatMetric(comparison.early.avg_steps, "", 0),
                        recent: formatMetric(comparison.recent.avg_steps, "", 0),
                      },
                      {
                        label: "Average Sleep",
                        early: formatMetric(
                          comparison.early.avg_sleep_hours,
                          "hrs"
                        ),
                        recent: formatMetric(
                          comparison.recent.avg_sleep_hours,
                          "hrs"
                        ),
                      },
                      {
                        label: "Average Sitting",
                        early: formatMinutesToHours(
                          comparison.early.avg_sitting_minutes
                        ),
                        recent: formatMinutesToHours(
                          comparison.recent.avg_sitting_minutes
                        ),
                      },
                      {
                        label: "Average Stress",
                        early:
                          comparison.early.avg_stress_level !== null &&
                          comparison.early.avg_stress_level !== undefined
                            ? `${comparison.early.avg_stress_level}/10`
                            : "Unavailable",
                        recent:
                          comparison.recent.avg_stress_level !== null &&
                          comparison.recent.avg_stress_level !== undefined
                            ? `${comparison.recent.avg_stress_level}/10`
                            : "Unavailable",
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-4 space-y-2"
                      >
                        <p className="text-xs font-medium text-slate-400">
                          {row.label}
                        </p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Earlier:</span>
                          <span className="font-semibold text-slate-200">
                            {row.early}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-cyan-400">Recent:</span>
                          <span className="font-semibold text-white">
                            {row.recent}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <div className="glass-panel p-5 text-xs text-slate-400">
                  At least 2 saved daily records are required to generate a
                  before-and-after comparison. Currently showing {timeline.length}{" "}
                  day.
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
