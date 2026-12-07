import { useEffect, useState } from "react";
import {
  FiCalendar,
  FiEdit2,
  FiInfo,
  FiPlus,
  FiSave,
  FiTrash2,
  FiTrendingUp,
  FiX,
} from "react-icons/fi";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBanner,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { TrendChart } from "../features/evolution/TrendChart";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatHeightUnit,
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
  getTodayISO,
} from "../utils/formatters";

function toNullableFloat(val) {
  if (val === "" || val === null || val === undefined) return null;
  const n = parseFloat(val);
  return Number.isNaN(n) ? null : n;
}

export function BodyEvolutionPage() {
  useDocumentTitle("Body Evolution");
  const { refreshTick, triggerGlobalRefresh } = useAvenour();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  // Body measurement add/edit state
  const [editingMeas, setEditingMeas] = useState(null);
  const [measForm, setMeasForm] = useState({
    recorded_at: getTodayISO(),
    weight: "",
    height: "",
    target_weight: "",
    waist_cm: "",
    chest_cm: "",
    arm_cm: "",
    thigh_cm: "",
    notes: "",
  });
  const [savingMeas, setSavingMeas] = useState(false);
  const [deleteMeasTarget, setDeleteMeasTarget] = useState(null);
  const [deletingMeas, setDeletingMeas] = useState(false);

  const loadEvolution = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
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
  }, [refreshTick]);

  const handleFilter = (e) => {
    e.preventDefault();
    loadEvolution();
  };

  const resetMeasForm = () => {
    setEditingMeas(null);
    setMeasForm({
      recorded_at: getTodayISO(),
      weight: "",
      height: "",
      target_weight: "",
      waist_cm: "",
      chest_cm: "",
      arm_cm: "",
      thigh_cm: "",
      notes: "",
    });
  };

  const startEditMeas = (item) => {
    setEditingMeas(item);
    setMeasForm({
      recorded_at: (item.recorded_at || getTodayISO()).slice(0, 10),
      weight: item.weight ?? "",
      height: item.height ?? "",
      target_weight: item.target_weight ?? "",
      waist_cm: item.waist_cm ?? "",
      chest_cm: item.chest_cm ?? "",
      arm_cm: item.arm_cm ?? "",
      thigh_cm: item.thigh_cm ?? "",
      notes: item.notes || "",
    });
  };

  const handleSaveMeasurement = async (e) => {
    e.preventDefault();
    setBanner(null);

    const payload = {
      recorded_at: measForm.recorded_at,
      weight: toNullableFloat(measForm.weight),
      height: toNullableFloat(measForm.height),
      target_weight: toNullableFloat(measForm.target_weight),
      waist_cm: toNullableFloat(measForm.waist_cm),
      chest_cm: toNullableFloat(measForm.chest_cm),
      arm_cm: toNullableFloat(measForm.arm_cm),
      thigh_cm: toNullableFloat(measForm.thigh_cm),
      notes: measForm.notes.trim() || null,
      measurement_units:
        data?.body_measurements?.measurement_units || "metric",
    };

    const hasAnyMeasurement =
      payload.weight !== null ||
      payload.height !== null ||
      payload.waist_cm !== null ||
      payload.chest_cm !== null ||
      payload.arm_cm !== null ||
      payload.thigh_cm !== null;

    if (!hasAnyMeasurement) {
      setBanner({
        type: "error",
        message: "Enter at least one body measurement value before saving.",
      });
      return;
    }

    setSavingMeas(true);
    try {
      if (editingMeas) {
        await avenourApi.updateMeasurement(editingMeas.id, payload);
        setBanner({
          type: "success",
          message: "Body measurement updated.",
        });
      } else {
        await avenourApi.createMeasurement(payload);
        setBanner({
          type: "success",
          message: "Body measurement saved to MongoDB.",
        });
      }
      resetMeasForm();
      await loadEvolution();
      triggerGlobalRefresh();
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Could not save body measurement."),
      });
    } finally {
      setSavingMeas(false);
    }
  };

  const handleConfirmDeleteMeas = async () => {
    if (!deleteMeasTarget) return;
    setDeletingMeas(true);
    try {
      await avenourApi.deleteMeasurement(deleteMeasTarget.id);
      if (editingMeas?.id === deleteMeasTarget.id) {
        resetMeasForm();
      }
      setDeleteMeasTarget(null);
      setBanner({ type: "success", message: "Measurement entry deleted." });
      await loadEvolution();
      triggerGlobalRefresh();
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Failed to delete measurement."),
      });
      setDeleteMeasTarget(null);
    } finally {
      setDeletingMeas(false);
    }
  };

  const timeline = data?.timeline || [];
  const measurements = data?.body_measurements || {};
  const baseline = measurements.profile_baseline || {};
  const measurementHistory = measurements.history || [];
  const units = measurements.measurement_units || "metric";
  const comparison = data?.comparison;

  return (
    <div className="space-y-6">
      {banner && (
        <StatusBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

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

          {/* Add / Edit Body Measurements */}
          <section className="glass-panel p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Body Measurements & Weight History
                </h3>
                <p className="text-xs text-slate-400">
                  Baseline Height:{" "}
                  {formatMetric(baseline.height, formatHeightUnit(units))} |
                  Current Weight:{" "}
                  {formatMetric(
                    baseline.current_weight,
                    formatWeightUnit(units)
                  )}{" "}
                  | Target:{" "}
                  {formatMetric(baseline.target_weight, formatWeightUnit(units))}
                </p>
              </div>
              {editingMeas && (
                <button
                  type="button"
                  onClick={resetMeasForm}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <FiX className="h-3.5 w-3.5" />
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveMeasurement} className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={measForm.recorded_at}
                    onChange={(e) =>
                      setMeasForm((p) => ({ ...p, recorded_at: e.target.value }))
                    }
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Weight ({formatWeightUnit(units)})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    placeholder="Weight"
                    value={measForm.weight}
                    onChange={(e) =>
                      setMeasForm((p) => ({ ...p, weight: e.target.value }))
                    }
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Height ({formatHeightUnit(units)})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    placeholder="Height"
                    value={measForm.height}
                    onChange={(e) =>
                      setMeasForm((p) => ({ ...p, height: e.target.value }))
                    }
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Waist (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    placeholder="Waist cm"
                    value={measForm.waist_cm}
                    onChange={(e) =>
                      setMeasForm((p) => ({ ...p, waist_cm: e.target.value }))
                    }
                    className="input-field py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  placeholder="Chest (cm, opt.)"
                  value={measForm.chest_cm}
                  onChange={(e) =>
                    setMeasForm((p) => ({ ...p, chest_cm: e.target.value }))
                  }
                  className="input-field py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  placeholder="Arm (cm, opt.)"
                  value={measForm.arm_cm}
                  onChange={(e) =>
                    setMeasForm((p) => ({ ...p, arm_cm: e.target.value }))
                  }
                  className="input-field py-2 text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  placeholder="Thigh (cm, opt.)"
                  value={measForm.thigh_cm}
                  onChange={(e) =>
                    setMeasForm((p) => ({ ...p, thigh_cm: e.target.value }))
                  }
                  className="input-field py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={savingMeas}
                  className="btn-primary py-2 text-xs"
                >
                  {editingMeas ? (
                    <FiSave className="h-3.5 w-3.5" />
                  ) : (
                    <FiPlus className="h-3.5 w-3.5" />
                  )}
                  {savingMeas
                    ? "Saving..."
                    : editingMeas
                    ? "Update Measurement"
                    : "Add Measurement"}
                </button>
              </div>
            </form>

            {measurementHistory.length > 0 && (
              <div className="space-y-3 pt-2">
                {measurementHistory.length >= 2 && (
                  <TrendChart
                    title={`Weight History (${formatWeightUnit(units)})`}
                    unit={formatWeightUnit(units)}
                    color="#ef4444"
                    points={measurementHistory.map((m) => ({
                      label: m.recorded_at.slice(0, 10),
                      value: m.weight,
                    }))}
                  />
                )}

                <div className="space-y-2">
                  {measurementHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-charcoal-950/70 px-4 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap gap-3 text-slate-300">
                        <strong className="text-white">
                          {item.recorded_at.slice(0, 10)}
                        </strong>
                        {item.weight !== null && item.weight !== undefined && (
                          <span>
                            Weight: {item.weight}{" "}
                            {formatWeightUnit(item.measurement_units)}
                          </span>
                        )}
                        {item.waist_cm && <span>Waist: {item.waist_cm} cm</span>}
                        {item.chest_cm && <span>Chest: {item.chest_cm} cm</span>}
                        {item.arm_cm && <span>Arm: {item.arm_cm} cm</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditMeas(item)}
                          className="btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          <FiEdit2 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteMeasTarget(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/20"
                        >
                          <FiTrash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {timeline.length === 0 ? (
            <EmptyState
              icon={FiCalendar}
              title="No Lifestyle History in Selected Range"
              description="Log daily nutrition, physical activity, movement, sleep, or hydration in Lifestyle Integration to visualize real historical trends."
              actionLabel="Log Daily Lifestyle"
              actionTo="/lifestyle"
            />
          ) : (
            <>
              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <TrendChart
                  title="Nutrition Energy Trend"
                  unit="kcal"
                  color="#22d3ee"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.calories,
                  }))}
                />
                <TrendChart
                  title="Activity Duration Trend"
                  unit="min"
                  color="#ef4444"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.activity_session_minutes ?? t.active_minutes,
                  }))}
                />
                <TrendChart
                  title="Daily Steps Trend"
                  unit="steps"
                  color="#06b6d4"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.steps,
                  }))}
                />
                <TrendChart
                  title="Sleep Duration Trend"
                  unit="hrs"
                  color="#fb7185"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.sleep_hours,
                  }))}
                />
                <TrendChart
                  title="Hydration Trend"
                  unit="ml"
                  color="#22d3ee"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.water_ml,
                  }))}
                />
                <TrendChart
                  title="Lifestyle Consistency (Logs per Day)"
                  unit="logs"
                  color="#38bdf8"
                  points={timeline.map((t) => ({
                    label: t.date,
                    value: t.records_count,
                  }))}
                />
              </section>

              {comparison ? (
                <section className="glass-panel p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Before & After Habit Comparison
                    </h3>
                    <p className="text-xs text-slate-400">
                      Comparing earlier period ({comparison.early_period}) vs.
                      recent period ({comparison.recent_period})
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
                        label: "Average Calories",
                        early: formatMetric(
                          comparison.early.avg_calories,
                          "kcal",
                          0
                        ),
                        recent: formatMetric(
                          comparison.recent.avg_calories,
                          "kcal",
                          0
                        ),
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
                  At least 2 saved dates are needed to compute a before-and-after
                  comparison. Currently showing {timeline.length} date(s).
                </div>
              )}
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteMeasTarget)}
        title="Delete Body Measurement"
        message={`Delete body measurement recorded on ${deleteMeasTarget?.recorded_at?.slice(0, 10)}?`}
        confirmLabel="Delete Measurement"
        loading={deletingMeas}
        onConfirm={handleConfirmDeleteMeas}
        onCancel={() => setDeleteMeasTarget(null)}
      />
    </div>
  );
}
