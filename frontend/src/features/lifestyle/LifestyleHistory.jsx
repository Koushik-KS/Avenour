import { FiCalendar, FiEdit2, FiTrash2 } from "react-icons/fi";
import { EmptyState } from "../../components/common/StateFeedback";
import {
  formatLabel,
  formatMetric,
  formatMinutesToHours,
} from "../../utils/formatters";

export function LifestyleHistory({ records, onEdit, onDelete, deletingId }) {
  if (!records || records.length === 0) {
    return (
      <EmptyState
        icon={FiCalendar}
        title="No Saved Lifestyle History"
        description="Use the form above to record your daily nutrition, activity, movement, sitting, sleep, or mental wellness entries."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-white">
          Saved Lifestyle History ({records.length})
        </h3>
      </div>

      <div className="space-y-3">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="glass-panel p-5 space-y-4 border-slate-800/90"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <FiCalendar className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-white">
                  {rec.date}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(rec)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <FiEdit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(rec.id)}
                  disabled={deletingId === rec.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                  {deletingId === rec.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Steps</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {formatMetric(rec.movement?.steps, "", 0)}
                </p>
              </div>
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Active Min</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {formatMetric(rec.movement?.active_minutes, "min", 0)}
                </p>
              </div>
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Sitting</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {formatMinutesToHours(rec.sitting?.sitting_duration_minutes)}
                </p>
              </div>
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Sleep</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {formatMetric(rec.sleep?.sleep_duration_hours, "hrs")}
                  {rec.sleep?.sleep_quality
                    ? ` (${formatLabel(rec.sleep.sleep_quality)})`
                    : ""}
                </p>
              </div>
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Focus / Stress</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {rec.mental_wellness?.focus_level ?? "N/A"} /{" "}
                  {rec.mental_wellness?.stress_level ?? "N/A"}
                </p>
              </div>
              <div className="rounded-lg bg-charcoal-950/70 p-2.5 border border-slate-800/70">
                <p className="text-slate-400">Water</p>
                <p className="mt-1 font-semibold text-slate-100">
                  {formatMetric(rec.additional_info?.water_intake_ml, "ml", 0)}
                </p>
              </div>
            </div>

            {(rec.nutrition?.length > 0 ||
              rec.physical_activities?.length > 0 ||
              rec.additional_info?.daily_notes) && (
              <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2 pt-1">
                {rec.nutrition?.length > 0 && (
                  <div className="rounded-xl border border-slate-800/70 bg-charcoal-950/60 p-3 space-y-1">
                    <p className="font-semibold text-cyan-300">
                      Meals ({rec.nutrition.length})
                    </p>
                    {rec.nutrition.map((m, idx) => (
                      <p key={idx} className="text-slate-300">
                        <span className="uppercase text-slate-400">
                          {m.meal_type}:
                        </span>{" "}
                        {m.food_name} ({m.quantity})
                        {m.calories !== null && m.calories !== undefined
                          ? ` — ${m.calories} kcal`
                          : ""}
                      </p>
                    ))}
                  </div>
                )}

                {rec.physical_activities?.length > 0 && (
                  <div className="rounded-xl border border-slate-800/70 bg-charcoal-950/60 p-3 space-y-1">
                    <p className="font-semibold text-red-400">
                      Activities ({rec.physical_activities.length})
                    </p>
                    {rec.physical_activities.map((a, idx) => (
                      <p key={idx} className="text-slate-300">
                        {a.activity_type} — {a.duration_minutes} min (
                        {formatLabel(a.intensity)})
                      </p>
                    ))}
                  </div>
                )}

                {rec.additional_info?.daily_notes && (
                  <div className="md:col-span-2 rounded-xl border border-slate-800/70 bg-charcoal-950/60 p-3">
                    <span className="font-semibold text-slate-300">Notes: </span>
                    <span className="text-slate-400">
                      {rec.additional_info.daily_notes}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
