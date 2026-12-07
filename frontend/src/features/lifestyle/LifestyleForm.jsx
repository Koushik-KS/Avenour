import { useEffect, useState } from "react";
import {
  FiActivity,
  FiCoffee,
  FiDroplet,
  FiMoon,
  FiPlus,
  FiSave,
  FiSmile,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { getTodayISO } from "../../utils/formatters";

const EMPTY_MEAL = {
  meal_type: "breakfast",
  food_name: "",
  quantity: "",
  calories: "",
  protein_g: "",
  carbs_g: "",
  fat_g: "",
};

const EMPTY_ACTIVITY = {
  activity_type: "",
  duration_minutes: "",
  intensity: "moderate",
};

function toNullableNumber(val, asInt = false) {
  if (val === "" || val === null || val === undefined) return null;
  const num = asInt ? parseInt(val, 10) : parseFloat(val);
  return Number.isNaN(num) ? null : num;
}

function buildInitialState(editingRecord) {
  if (!editingRecord) {
    return {
      date: getTodayISO(),
      nutrition: [],
      physical_activities: [],
      steps: "",
      active_minutes: "",
      sitting_duration_minutes: "",
      sleep_duration_hours: "",
      sleep_quality: "",
      focus_level: "",
      stress_level: "",
      mood: "",
      water_intake_ml: "",
      daily_notes: "",
    };
  }

  return {
    date: editingRecord.date || getTodayISO(),
    nutrition: (editingRecord.nutrition || []).map((m) => ({
      meal_type: m.meal_type || "breakfast",
      food_name: m.food_name || "",
      quantity: m.quantity || "",
      calories: m.calories ?? "",
      protein_g: m.protein_g ?? "",
      carbs_g: m.carbs_g ?? "",
      fat_g: m.fat_g ?? "",
    })),
    physical_activities: (editingRecord.physical_activities || []).map((a) => ({
      activity_type: a.activity_type || "",
      duration_minutes: a.duration_minutes ?? "",
      intensity: a.intensity || "moderate",
    })),
    steps: editingRecord.movement?.steps ?? "",
    active_minutes: editingRecord.movement?.active_minutes ?? "",
    sitting_duration_minutes:
      editingRecord.sitting?.sitting_duration_minutes ?? "",
    sleep_duration_hours: editingRecord.sleep?.sleep_duration_hours ?? "",
    sleep_quality: editingRecord.sleep?.sleep_quality || "",
    focus_level: editingRecord.mental_wellness?.focus_level ?? "",
    stress_level: editingRecord.mental_wellness?.stress_level ?? "",
    mood: editingRecord.mental_wellness?.mood || "",
    water_intake_ml: editingRecord.additional_info?.water_intake_ml ?? "",
    daily_notes: editingRecord.additional_info?.daily_notes || "",
  };
}

export function LifestyleForm({
  editingRecord,
  existingDates,
  onSelectExistingForDate,
  onSubmit,
  onCancelEdit,
  isSubmitting,
}) {
  const [form, setForm] = useState(() => buildInitialState(editingRecord));
  const [mealDraft, setMealDraft] = useState(EMPTY_MEAL);
  const [activityDraft, setActivityDraft] = useState(EMPTY_ACTIVITY);
  const [validationError, setValidationError] = useState(null);
  const [submissionToken, setSubmissionToken] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `tok-${Date.now()}`
  );

  useEffect(() => {
    setForm(buildInitialState(editingRecord));
    setValidationError(null);
    setSubmissionToken(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `tok-${Date.now()}`
    );
  }, [editingRecord]);

  const conflictingRecord =
    !editingRecord && existingDates?.find((r) => r.date === form.date);

  const handleAddMeal = () => {
    if (!mealDraft.food_name.trim() || !mealDraft.quantity.trim()) {
      setValidationError(
        "Please enter both Food Name and Quantity before adding a meal."
      );
      return;
    }
    setValidationError(null);
    setForm((prev) => ({
      ...prev,
      nutrition: [...prev.nutrition, { ...mealDraft }],
    }));
    setMealDraft(EMPTY_MEAL);
  };

  const handleAddActivity = () => {
    const mins = parseInt(activityDraft.duration_minutes, 10);
    if (!activityDraft.activity_type.trim() || Number.isNaN(mins) || mins <= 0) {
      setValidationError(
        "Please enter an Activity Type and a positive duration in minutes."
      );
      return;
    }
    setValidationError(null);
    setForm((prev) => ({
      ...prev,
      physical_activities: [
        ...prev.physical_activities,
        { ...activityDraft, duration_minutes: mins },
      ],
    }));
    setActivityDraft(EMPTY_ACTIVITY);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setValidationError(null);

    if (!form.date) {
      setValidationError("Please select a valid date.");
      return;
    }

    // If user typed a meal draft or activity draft without clicking Add, validate and include it cleanly
    let finalMeals = [...form.nutrition];
    if (mealDraft.food_name.trim() || mealDraft.quantity.trim()) {
      if (!mealDraft.food_name.trim() || !mealDraft.quantity.trim()) {
        setValidationError(
          "Complete both Food Name and Quantity for your draft meal, or clear it."
        );
        return;
      }
      finalMeals.push({ ...mealDraft });
    }

    let finalActivities = [...form.physical_activities];
    if (activityDraft.activity_type.trim() || activityDraft.duration_minutes !== "") {
      const mins = parseInt(activityDraft.duration_minutes, 10);
      if (!activityDraft.activity_type.trim() || Number.isNaN(mins) || mins <= 0) {
        setValidationError(
          "Complete both Activity Type and positive Duration for your draft activity, or clear it."
        );
        return;
      }
      finalActivities.push({ ...activityDraft, duration_minutes: mins });
    }

    const focus = toNullableNumber(form.focus_level, true);
    const stress = toNullableNumber(form.stress_level, true);
    const sleepHrs = toNullableNumber(form.sleep_duration_hours, false);

    if (focus !== null && (focus < 1 || focus > 10)) {
      setValidationError("Focus level must be between 1 and 10.");
      return;
    }
    if (stress !== null && (stress < 1 || stress > 10)) {
      setValidationError("Stress level must be between 1 and 10.");
      return;
    }
    if (sleepHrs !== null && (sleepHrs <= 0 || sleepHrs > 24)) {
      setValidationError("Sleep duration must be between 0.1 and 24 hours.");
      return;
    }

    const hasAnyData =
      finalMeals.length > 0 ||
      finalActivities.length > 0 ||
      form.steps !== "" ||
      form.active_minutes !== "" ||
      form.sitting_duration_minutes !== "" ||
      form.sleep_duration_hours !== "" ||
      form.sleep_quality !== "" ||
      form.focus_level !== "" ||
      form.stress_level !== "" ||
      form.mood.trim() !== "" ||
      form.water_intake_ml !== "" ||
      form.daily_notes.trim() !== "";

    if (!hasAnyData) {
      setValidationError(
        "Enter at least one lifestyle metric, meal, or activity before saving."
      );
      return;
    }

    const payload = {
      date: form.date,
      nutrition: finalMeals.map((m) => ({
        meal_type: m.meal_type,
        food_name: m.food_name.trim(),
        quantity: m.quantity.trim(),
        calories: toNullableNumber(m.calories),
        protein_g: toNullableNumber(m.protein_g),
        carbs_g: toNullableNumber(m.carbs_g),
        fat_g: toNullableNumber(m.fat_g),
      })),
      physical_activities: finalActivities.map((a) => ({
        activity_type: a.activity_type.trim(),
        duration_minutes: parseInt(a.duration_minutes, 10),
        intensity: a.intensity,
      })),
      movement: {
        steps: toNullableNumber(form.steps, true),
        active_minutes: toNullableNumber(form.active_minutes, true),
      },
      sitting: {
        sitting_duration_minutes: toNullableNumber(
          form.sitting_duration_minutes,
          true
        ),
      },
      sleep: {
        sleep_duration_hours: sleepHrs,
        sleep_quality: form.sleep_quality || null,
      },
      mental_wellness: {
        focus_level: focus,
        stress_level: stress,
        mood: form.mood.trim() || null,
      },
      additional_info: {
        water_intake_ml: toNullableNumber(form.water_intake_ml, true),
        daily_notes: form.daily_notes.trim() || null,
      },
      submission_token: editingRecord ? undefined : submissionToken,
    };

    const ok = await onSubmit(payload);
    if (ok && !editingRecord) {
      setMealDraft(EMPTY_MEAL);
      setActivityDraft(EMPTY_ACTIVITY);
      setForm(buildInitialState(null));
      setSubmissionToken(
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `tok-${Date.now()}`
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-semibold text-white">
            {editingRecord
              ? `Editing Record: ${editingRecord.date}`
              : "Log Daily Lifestyle Record"}
          </h3>
          <p className="text-xs text-slate-400">
            Leave unmeasured fields blank so they stay marked as unavailable
            instead of zero.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            className="input-field w-auto py-2 text-xs"
            required
          />
          {editingRecord && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="btn-secondary py-2 text-xs"
            >
              <FiX className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {conflictingRecord && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-500/40 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
          <span>
            A record already exists for {form.date}. To prevent duplicate entries,
            load it for editing instead.
          </span>
          <button
            type="button"
            onClick={() => onSelectExistingForDate(conflictingRecord)}
            className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-medium text-amber-100 hover:bg-amber-500/25 shrink-0"
          >
            Edit Existing Record
          </button>
        </div>
      )}

      {validationError && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {validationError}
        </div>
      )}

      {/* Nutrition Section */}
      <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
        <div className="flex items-center gap-2 text-cyan-300">
          <FiCoffee className="h-4 w-4" />
          <h4 className="text-sm font-semibold">Nutrition</h4>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={mealDraft.meal_type}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, meal_type: e.target.value }))
            }
            className="input-field"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
          <input
            type="text"
            placeholder="Food name (e.g. Oats with berries)"
            value={mealDraft.food_name}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, food_name: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="text"
            placeholder="Quantity (e.g. 1 bowl / 200g)"
            value={mealDraft.quantity}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, quantity: e.target.value }))
            }
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <input
            type="number"
            min="0"
            step="any"
            placeholder="Calories (optional)"
            value={mealDraft.calories}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, calories: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="number"
            min="0"
            step="any"
            placeholder="Protein g (opt.)"
            value={mealDraft.protein_g}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, protein_g: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="number"
            min="0"
            step="any"
            placeholder="Carbs g (opt.)"
            value={mealDraft.carbs_g}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, carbs_g: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="number"
            min="0"
            step="any"
            placeholder="Fat g (opt.)"
            value={mealDraft.fat_g}
            onChange={(e) =>
              setMealDraft((p) => ({ ...p, fat_g: e.target.value }))
            }
            className="input-field"
          />
          <button
            type="button"
            onClick={handleAddMeal}
            className="btn-secondary col-span-2 sm:col-span-1"
          >
            <FiPlus className="h-4 w-4" />
            Add Meal
          </button>
        </div>

        {form.nutrition.length > 0 && (
          <div className="space-y-2 pt-2">
            {form.nutrition.map((meal, idx) => (
              <div
                key={`${meal.food_name}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-charcoal-900 px-3 py-2 text-xs"
              >
                <div>
                  <span className="uppercase text-cyan-400 font-semibold mr-2">
                    {meal.meal_type}
                  </span>
                  <span className="text-slate-100 font-medium">
                    {meal.food_name}
                  </span>{" "}
                  <span className="text-slate-400">({meal.quantity})</span>
                  {meal.calories !== "" && meal.calories !== null && (
                    <span className="ml-2 text-slate-400">
                      | {meal.calories} kcal
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      nutrition: p.nutrition.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-red-400"
                  aria-label="Remove meal"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Physical Activity Section */}
      <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
        <div className="flex items-center gap-2 text-red-400">
          <FiActivity className="h-4 w-4" />
          <h4 className="text-sm font-semibold">Physical Activity</h4>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            placeholder="Activity type (e.g. Running, Yoga)"
            value={activityDraft.activity_type}
            onChange={(e) =>
              setActivityDraft((p) => ({ ...p, activity_type: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="number"
            min="1"
            max="1440"
            placeholder="Duration (minutes)"
            value={activityDraft.duration_minutes}
            onChange={(e) =>
              setActivityDraft((p) => ({
                ...p,
                duration_minutes: e.target.value,
              }))
            }
            className="input-field"
          />
          <select
            value={activityDraft.intensity}
            onChange={(e) =>
              setActivityDraft((p) => ({ ...p, intensity: e.target.value }))
            }
            className="input-field"
          >
            <option value="low">Low Intensity</option>
            <option value="moderate">Moderate Intensity</option>
            <option value="vigorous">Vigorous Intensity</option>
          </select>
          <button
            type="button"
            onClick={handleAddActivity}
            className="btn-secondary"
          >
            <FiPlus className="h-4 w-4" />
            Add Activity
          </button>
        </div>

        {form.physical_activities.length > 0 && (
          <div className="space-y-2 pt-2">
            {form.physical_activities.map((act, idx) => (
              <div
                key={`${act.activity_type}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-charcoal-900 px-3 py-2 text-xs"
              >
                <div>
                  <span className="text-slate-100 font-medium">
                    {act.activity_type}
                  </span>{" "}
                  <span className="text-slate-400">
                    | {act.duration_minutes} min | {act.intensity}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      physical_activities: p.physical_activities.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                  className="text-slate-400 hover:text-red-400"
                  aria-label="Remove activity"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Movement, Sitting, Sleep */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <h4 className="text-sm font-semibold text-cyan-300">Movement</h4>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Steps</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 8500"
              value={form.steps}
              onChange={(e) => setForm((p) => ({ ...p, steps: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Active Minutes
            </label>
            <input
              type="number"
              min="0"
              max="1440"
              placeholder="e.g. 45"
              value={form.active_minutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, active_minutes: e.target.value }))
              }
              className="input-field"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <h4 className="text-sm font-semibold text-red-400">Sitting</h4>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Sitting Duration (minutes)
            </label>
            <input
              type="number"
              min="0"
              max="1440"
              placeholder="e.g. 420"
              value={form.sitting_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sitting_duration_minutes: e.target.value,
                }))
              }
              className="input-field"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div className="flex items-center gap-2 text-cyan-300">
            <FiMoon className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Sleep</h4>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Sleep Duration (hours)
            </label>
            <input
              type="number"
              min="0.5"
              max="24"
              step="0.1"
              placeholder="e.g. 7.5"
              value={form.sleep_duration_hours}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sleep_duration_hours: e.target.value,
                }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Self-Reported Sleep Quality
            </label>
            <select
              value={form.sleep_quality}
              onChange={(e) =>
                setForm((p) => ({ ...p, sleep_quality: e.target.value }))
              }
              className="input-field"
            >
              <option value="">Not specified</option>
              <option value="poor">Poor</option>
              <option value="fair">Fair</option>
              <option value="good">Good</option>
              <option value="excellent">Excellent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mental Wellness & Additional Info */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div className="flex items-center gap-2 text-cyan-300">
            <FiSmile className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Mental Wellness</h4>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Focus Level (1-10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                placeholder="1 - 10"
                value={form.focus_level}
                onChange={(e) =>
                  setForm((p) => ({ ...p, focus_level: e.target.value }))
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Stress Level (1-10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                placeholder="1 - 10"
                value={form.stress_level}
                onChange={(e) =>
                  setForm((p) => ({ ...p, stress_level: e.target.value }))
                }
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Mood (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Calm, Energized, Fatigued"
              value={form.mood}
              onChange={(e) => setForm((p) => ({ ...p, mood: e.target.value }))}
              className="input-field"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div className="flex items-center gap-2 text-cyan-300">
            <FiDroplet className="h-4 w-4" />
            <h4 className="text-sm font-semibold">Additional Information</h4>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Water Intake (ml, optional)
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 2200"
              value={form.water_intake_ml}
              onChange={(e) =>
                setForm((p) => ({ ...p, water_intake_ml: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Daily Notes (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Energy observations, posture breaks, recovery notes..."
              value={form.daily_notes}
              onChange={(e) =>
                setForm((p) => ({ ...p, daily_notes: e.target.value }))
              }
              className="input-field resize-none"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={isSubmitting || Boolean(conflictingRecord)}
          className="btn-primary px-6"
        >
          <FiSave className="h-4 w-4" />
          {isSubmitting
            ? "Saving..."
            : editingRecord
            ? "Update Lifestyle Record"
            : "Save Lifestyle Record"}
        </button>
      </div>
    </form>
  );
}
