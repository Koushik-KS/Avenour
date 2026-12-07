import {
  FiCalendar,
  FiClock,
  FiCpu,
  FiEdit2,
  FiEdit3,
  FiTrash2,
} from "react-icons/fi";
import { EmptyState } from "../../components/common/StateFeedback";
import {
  formatLabel,
  formatMinutesToHours,
  LIFESTYLE_CATEGORIES,
} from "../../utils/formatters";

function NutritionSourceBadge({ source }) {
  if (!source) return null;
  if (source === "ai_estimated") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
        <FiCpu className="h-2.5 w-2.5" />
        AI-Estimated
      </span>
    );
  }
  if (source === "ai_corrected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
        <FiEdit3 className="h-2.5 w-2.5" />
        AI-Estimated (Corrected)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-slate-700 bg-charcoal-900 px-2 py-0.5 text-[10px] font-medium text-slate-400">
      Manual
    </span>
  );
}

export function LifestyleHistory({
  records,
  categoryFilter,
  onCategoryFilterChange,
  onEdit,
  onRequestDelete,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-semibold text-white">
          Saved Lifestyle Records ({records?.length || 0})
        </h3>
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          aria-label="Filter lifestyle records by category"
          className="input-field w-auto py-2 text-xs"
        >
          <option value="">All Categories</option>
          {LIFESTYLE_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {!records || records.length === 0 ? (
        <EmptyState
          icon={FiCalendar}
          title="No Saved Lifestyle Records"
          description="Use the form above to record meals, physical activities, movement, sleep, hydration, or wellness habits."
        />
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const nutritionSource =
              rec.category === "nutrition"
                ? rec.values?.nutrition_source || "manual"
                : null;
            const entries = Object.entries(rec.values || {}).filter(
              ([k, v]) =>
                k !== "nutrition_source" &&
                v !== null &&
                v !== undefined &&
                v !== ""
            );
            return (
              <div
                key={rec.id}
                className="glass-panel p-4 sm:p-5 space-y-3 border-slate-800/90"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-300">
                      {formatLabel(rec.category)}
                    </span>
                    <NutritionSourceBadge source={nutritionSource} />
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                      <FiClock className="h-3.5 w-3.5 text-slate-400" />
                      {rec.recorded_at?.replace("T", " ")}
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
                      onClick={() => onRequestDelete(rec)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 text-xs">
                  {entries.map(([key, val]) => {
                    let displayVal = String(val);
                    if (key === "sitting_duration_minutes") {
                      displayVal = formatMinutesToHours(val);
                    } else if (key === "water_intake_ml") {
                      displayVal = `${val} ml`;
                    } else if (key === "sleep_duration_hours") {
                      displayVal = `${val} hrs`;
                    } else if (key === "duration_minutes") {
                      displayVal = `${val} min`;
                    } else if (key === "calories") {
                      displayVal = `${val} kcal`;
                    } else if (key.endsWith("_g")) {
                      displayVal = `${val} g`;
                    }
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-slate-800/70 bg-charcoal-950/70 p-2.5"
                      >
                        <p className="text-[11px] text-slate-400">
                          {formatLabel(key)}
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-100">
                          {displayVal}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {rec.notes && (
                  <p className="rounded-lg border border-slate-800/70 bg-charcoal-950/60 px-3 py-2 text-xs text-slate-300">
                    <span className="font-semibold text-slate-400">Notes: </span>
                    {rec.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
