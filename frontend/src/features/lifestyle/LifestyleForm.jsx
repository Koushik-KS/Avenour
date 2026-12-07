import { useEffect, useState } from "react";
import {
  FiActivity,
  FiCamera,
  FiCoffee,
  FiCpu,
  FiDroplet,
  FiEdit3,
  FiMoon,
  FiSave,
  FiSliders,
  FiSmile,
  FiTrendingUp,
  FiX,
} from "react-icons/fi";
import {
  getNowDateTimeLocal,
  LIFESTYLE_CATEGORIES,
} from "../../utils/formatters";
import { FoodScannerPanel } from "./FoodScannerPanel";

const CATEGORY_ICONS = {
  nutrition: FiCoffee,
  physical_activity: FiActivity,
  movement: FiTrendingUp,
  sleep: FiMoon,
  hydration: FiDroplet,
  wellness: FiSmile,
};

function toNullableNumber(val, asInt = false) {
  if (val === "" || val === null || val === undefined) return null;
  const num = asInt ? parseInt(val, 10) : parseFloat(val);
  return Number.isNaN(num) ? null : num;
}

function extractFirstNumber(text) {
  const match = String(text || "").match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function scaleQuantityText(baseQty, factor) {
  const text = String(baseQty || "").trim();
  if (!text) return "";
  const match = text.match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (match) {
    const baseNum = parseFloat(match[1]);
    const scaled = Number((baseNum * factor).toFixed(2));
    return `${scaled}${match[2]}`;
  }
  return factor === 1 ? text : `${text} (x${factor})`;
}

function scaleMacro(baseVal, factor) {
  if (baseVal === "" || baseVal === null || baseVal === undefined) return "";
  const num = Number(baseVal);
  if (Number.isNaN(num)) return "";
  return String(Math.round(num * factor * 10) / 10);
}

function defaultValuesForCategory(category) {
  switch (category) {
    case "nutrition":
      return {
        meal_type: "breakfast",
        food_name: "",
        quantity: "",
        calories: "",
        protein_g: "",
        carbs_g: "",
        fat_g: "",
        nutrition_source: "manual",
      };
    case "physical_activity":
      return {
        activity_type: "",
        duration_minutes: "",
        intensity: "moderate",
      };
    case "movement":
      return {
        steps: "",
        active_minutes: "",
        sitting_duration_minutes: "",
      };
    case "sleep":
      return {
        sleep_duration_hours: "",
        sleep_quality: "",
      };
    case "hydration":
      return {
        water_intake_ml: "",
        beverage_type: "water",
      };
    case "wellness":
    default:
      return {
        focus_level: "",
        stress_level: "",
        energy_level: "",
        mood: "",
        habit_tag: "",
      };
  }
}

function buildInitialForm(editingRecord) {
  if (!editingRecord) {
    return {
      category: "nutrition",
      recorded_at: getNowDateTimeLocal(),
      values: defaultValuesForCategory("nutrition"),
      notes: "",
    };
  }
  const cat = editingRecord.category || "nutrition";
  const defaults = defaultValuesForCategory(cat);
  const merged = { ...defaults };
  Object.keys(defaults).forEach((k) => {
    const raw = editingRecord.values?.[k];
    merged[k] = raw === null || raw === undefined ? defaults[k] : raw;
  });

  return {
    category: cat,
    recorded_at: (editingRecord.recorded_at || getNowDateTimeLocal()).slice(0, 16),
    values: merged,
    notes: editingRecord.notes || "",
  };
}

export function LifestyleForm({
  editingRecord,
  onSubmit,
  onCancelEdit,
  isSubmitting,
}) {
  const [form, setForm] = useState(() => buildInitialForm(editingRecord));
  const [validationError, setValidationError] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [aiBaseline, setAiBaseline] = useState(null);
  const [activeMultiplier, setActiveMultiplier] = useState(1);
  const [submissionToken, setSubmissionToken] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `tok-${Date.now()}`
  );

  useEffect(() => {
    setForm(buildInitialForm(editingRecord));
    setValidationError(null);
    setAiBaseline(null);
    setActiveMultiplier(1);
    setScannerOpen(false);
    setSubmissionToken(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `tok-${Date.now()}`
    );
  }, [editingRecord]);

  const handleCategoryChange = (newCategory) => {
    if (editingRecord) return;
    setValidationError(null);
    setScannerOpen(false);
    setAiBaseline(null);
    setActiveMultiplier(1);
    setForm((prev) => ({
      ...prev,
      category: newCategory,
      values: defaultValuesForCategory(newCategory),
    }));
  };

  const setVal = (key, val) => {
    setForm((prev) => {
      const nextValues = { ...prev.values, [key]: val };
      if (
        prev.category === "nutrition" &&
        key !== "meal_type" &&
        key !== "nutrition_source" &&
        prev.values.nutrition_source === "ai_estimated"
      ) {
        nextValues.nutrition_source = "ai_corrected";
      }
      return {
        ...prev,
        values: nextValues,
      };
    });
  };

  const handleApplyScannedNutrition = (scanned) => {
    setValidationError(null);
    const baseline = {
      quantity: scanned.quantity || "",
      calories: scanned.calories ?? "",
      protein_g: scanned.protein_g ?? "",
      carbs_g: scanned.carbs_g ?? "",
      fat_g: scanned.fat_g ?? "",
    };
    setAiBaseline(baseline);
    setActiveMultiplier(1);
    setForm((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        food_name: scanned.food_name || "",
        quantity: scanned.quantity || "",
        calories:
          scanned.calories !== null && scanned.calories !== undefined
            ? String(scanned.calories)
            : "",
        protein_g:
          scanned.protein_g !== null && scanned.protein_g !== undefined
            ? String(scanned.protein_g)
            : "",
        carbs_g:
          scanned.carbs_g !== null && scanned.carbs_g !== undefined
            ? String(scanned.carbs_g)
            : "",
        fat_g:
          scanned.fat_g !== null && scanned.fat_g !== undefined
            ? String(scanned.fat_g)
            : "",
        nutrition_source: "ai_estimated",
      },
    }));
  };

  const applyScaleFactor = (factor, keepCustomQuantityText = false) => {
    if (!aiBaseline) return;
    setActiveMultiplier(factor);
    setForm((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        quantity: keepCustomQuantityText
          ? prev.values.quantity
          : scaleQuantityText(aiBaseline.quantity, factor),
        calories: scaleMacro(aiBaseline.calories, factor),
        protein_g: scaleMacro(aiBaseline.protein_g, factor),
        carbs_g: scaleMacro(aiBaseline.carbs_g, factor),
        fat_g: scaleMacro(aiBaseline.fat_g, factor),
        nutrition_source: factor === 1 ? "ai_estimated" : "ai_corrected",
      },
    }));
  };

  const detectedQuantityRatio = (() => {
    if (!aiBaseline) return null;
    const baseNum = extractFirstNumber(aiBaseline.quantity);
    const currNum = extractFirstNumber(form.values.quantity);
    if (!baseNum || !currNum) return null;
    const ratio = Number((currNum / baseNum).toFixed(2));
    if (Math.abs(ratio - activeMultiplier) < 0.01) return null;
    return ratio;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setValidationError(null);

    if (!form.recorded_at) {
      setValidationError("Please choose a valid date and time.");
      return;
    }

    const cat = form.category;
    const v = form.values;
    let cleanedValues = {};

    if (cat === "nutrition") {
      if (!String(v.food_name || "").trim() || !String(v.quantity || "").trim()) {
        setValidationError("Enter both Food Name and Quantity.");
        return;
      }
      cleanedValues = {
        meal_type: v.meal_type || "meal",
        food_name: String(v.food_name).trim(),
        quantity: String(v.quantity).trim(),
        calories: toNullableNumber(v.calories),
        protein_g: toNullableNumber(v.protein_g),
        carbs_g: toNullableNumber(v.carbs_g),
        fat_g: toNullableNumber(v.fat_g),
        nutrition_source: v.nutrition_source || "manual",
      };
    } else if (cat === "physical_activity") {
      const mins = toNullableNumber(v.duration_minutes, true);
      if (!String(v.activity_type || "").trim() || !mins || mins <= 0) {
        setValidationError(
          "Enter an Activity Type and a positive duration in minutes."
        );
        return;
      }
      cleanedValues = {
        activity_type: String(v.activity_type).trim(),
        duration_minutes: mins,
        intensity: v.intensity || "moderate",
      };
    } else if (cat === "movement") {
      const steps = toNullableNumber(v.steps, true);
      const active = toNullableNumber(v.active_minutes, true);
      const sitting = toNullableNumber(v.sitting_duration_minutes, true);
      if (steps === null && active === null && sitting === null) {
        setValidationError(
          "Provide at least one value: Steps, Active Minutes, or Sitting Duration."
        );
        return;
      }
      cleanedValues = {
        steps,
        active_minutes: active,
        sitting_duration_minutes: sitting,
      };
    } else if (cat === "sleep") {
      const hrs = toNullableNumber(v.sleep_duration_hours, false);
      const qual = v.sleep_quality || null;
      if (hrs !== null && (hrs <= 0 || hrs > 24)) {
        setValidationError("Sleep duration must be between 0.1 and 24 hours.");
        return;
      }
      if (hrs === null && !qual) {
        setValidationError("Provide Sleep Duration or Sleep Quality.");
        return;
      }
      cleanedValues = {
        sleep_duration_hours: hrs,
        sleep_quality: qual,
      };
    } else if (cat === "hydration") {
      const ml = toNullableNumber(v.water_intake_ml, true);
      if (!ml || ml <= 0) {
        setValidationError("Enter a positive water intake in milliliters.");
        return;
      }
      cleanedValues = {
        water_intake_ml: ml,
        beverage_type: String(v.beverage_type || "water").trim() || "water",
      };
    } else {
      const focus = toNullableNumber(v.focus_level, true);
      const stress = toNullableNumber(v.stress_level, true);
      const energy = toNullableNumber(v.energy_level, true);
      const mood = String(v.mood || "").trim() || null;
      const habit = String(v.habit_tag || "").trim() || null;
      if (
        (focus !== null && (focus < 1 || focus > 10)) ||
        (stress !== null && (stress < 1 || stress > 10)) ||
        (energy !== null && (energy < 1 || energy > 10))
      ) {
        setValidationError("Wellness scores must be between 1 and 10.");
        return;
      }
      if (
        focus === null &&
        stress === null &&
        energy === null &&
        !mood &&
        !habit
      ) {
        setValidationError(
          "Provide at least one wellness score, mood, or habit tag."
        );
        return;
      }
      cleanedValues = {
        focus_level: focus,
        stress_level: stress,
        energy_level: energy,
        mood,
        habit_tag: habit,
      };
    }

    const payload = {
      category: cat,
      recorded_at: form.recorded_at,
      values: cleanedValues,
      notes: form.notes.trim() || null,
      submission_token: editingRecord ? undefined : submissionToken,
    };

    const ok = await onSubmit(payload);
    if (ok && !editingRecord) {
      setAiBaseline(null);
      setActiveMultiplier(1);
      setScannerOpen(false);
      setForm({
        category: cat,
        recorded_at: getNowDateTimeLocal(),
        values: defaultValuesForCategory(cat),
        notes: "",
      });
      setSubmissionToken(
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `tok-${Date.now()}`
      );
    }
  };

  const nutritionSource = form.values?.nutrition_source || "manual";

  return (
    <form onSubmit={handleSubmit} className="glass-panel p-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-semibold text-white">
            {editingRecord
              ? "Edit Lifestyle Record"
              : "Log Timestamped Lifestyle Record"}
          </h3>
          <p className="text-xs text-slate-400">
            Choose a category, date/time, and relevant values. Unmeasured fields
            stay unavailable.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="datetime-local"
            value={form.recorded_at}
            onChange={(e) =>
              setForm((p) => ({ ...p, recorded_at: e.target.value }))
            }
            aria-label="Record date and time"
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

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {LIFESTYLE_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || FiActivity;
          const active = form.category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={Boolean(editingRecord && !active)}
              onClick={() => handleCategoryChange(cat.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? "border-cyan-400/70 bg-cyan-500/15 text-cyan-200 shadow-glowCyan"
                  : "border-slate-800 bg-charcoal-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200 disabled:opacity-40"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {validationError && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {validationError}
        </div>
      )}

      {/* Nutrition & Meals Section */}
      {form.category === "nutrition" && (
        <div className="space-y-4 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          {/* Header Bar with Scan Food Trigger & Source Provenance */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Meal Entry Details
              </span>
              {nutritionSource === "ai_estimated" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                  <FiCpu className="h-3 w-3" />
                  AI-Estimated
                </span>
              )}
              {nutritionSource === "ai_corrected" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                  <FiEdit3 className="h-3 w-3" />
                  AI-Estimated (User Corrected)
                </span>
              )}
              {nutritionSource === "manual" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-charcoal-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  Manual Entry
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setScannerOpen((open) => !open)}
              className="btn-secondary py-1.5 px-3 text-xs border-cyan-500/40 text-cyan-300 hover:text-white"
            >
              <FiCamera className="h-3.5 w-3.5" />
              {scannerOpen ? "Hide Food Scanner" : "Scan Food"}
            </button>
          </div>

          {scannerOpen && (
            <FoodScannerPanel
              onApplyNutrition={handleApplyScannedNutrition}
              onClose={() => setScannerOpen(false)}
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Meal Type
              </label>
              <select
                value={form.values.meal_type}
                onChange={(e) => setVal("meal_type", e.target.value)}
                className="input-field"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
                <option value="meal">Other Meal</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Food Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Grilled chicken & quinoa"
                value={form.values.food_name}
                onChange={(e) => setVal("food_name", e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Quantity / Serving Size *
              </label>
              <input
                type="text"
                placeholder="e.g. 1 bowl / 250g"
                value={form.values.quantity}
                onChange={(e) => setVal("quantity", e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* Quantity / Portion Scaling Controls when AI scan baseline exists */}
          {aiBaseline && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-charcoal-900/70 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <FiSliders className="h-3.5 w-3.5 text-cyan-400" />
                  Portion Scale:
                </span>
                {[0.5, 1, 1.5, 2].map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => applyScaleFactor(mult, false)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      Math.abs(activeMultiplier - mult) < 0.01
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                        : "border-slate-700 bg-charcoal-950 text-slate-300 hover:border-cyan-500/50"
                    }`}
                  >
                    {mult}x
                  </button>
                ))}
              </div>

              {detectedQuantityRatio && (
                <button
                  type="button"
                  onClick={() => applyScaleFactor(detectedQuantityRatio, true)}
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Update Nutrition for New Quantity (x{detectedQuantityRatio})
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Calories (kcal, opt.)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="kcal"
                value={form.values.calories}
                onChange={(e) => setVal("calories", e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Protein (g, opt.)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="g"
                value={form.values.protein_g}
                onChange={(e) => setVal("protein_g", e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Carbs (g, opt.)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="g"
                value={form.values.carbs_g}
                onChange={(e) => setVal("carbs_g", e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Fat (g, opt.)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="g"
                value={form.values.fat_g}
                onChange={(e) => setVal("fat_g", e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </div>
      )}

      {form.category === "physical_activity" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Activity Type *
            </label>
            <input
              type="text"
              placeholder="e.g. Brisk Walking, Cycling, Yoga"
              value={form.values.activity_type}
              onChange={(e) => setVal("activity_type", e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Duration (minutes) *
            </label>
            <input
              type="number"
              min="1"
              max="1440"
              placeholder="e.g. 40"
              value={form.values.duration_minutes}
              onChange={(e) => setVal("duration_minutes", e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Intensity
            </label>
            <select
              value={form.values.intensity}
              onChange={(e) => setVal("intensity", e.target.value)}
              className="input-field"
            >
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="vigorous">Vigorous</option>
            </select>
          </div>
        </div>
      )}

      {form.category === "movement" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Steps</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 8400"
              value={form.values.steps}
              onChange={(e) => setVal("steps", e.target.value)}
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
              value={form.values.active_minutes}
              onChange={(e) => setVal("active_minutes", e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Sitting Duration (minutes)
            </label>
            <input
              type="number"
              min="0"
              max="1440"
              placeholder="e.g. 360"
              value={form.values.sitting_duration_minutes}
              onChange={(e) => setVal("sitting_duration_minutes", e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      )}

      {form.category === "sleep" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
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
              value={form.values.sleep_duration_hours}
              onChange={(e) => setVal("sleep_duration_hours", e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Self-Reported Sleep Quality
            </label>
            <select
              value={form.values.sleep_quality}
              onChange={(e) => setVal("sleep_quality", e.target.value)}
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
      )}

      {form.category === "hydration" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Water / Fluid Intake (ml) *
            </label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 500"
              value={form.values.water_intake_ml}
              onChange={(e) => setVal("water_intake_ml", e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Beverage Type
            </label>
            <input
              type="text"
              placeholder="e.g. Water, Herbal Tea"
              value={form.values.beverage_type}
              onChange={(e) => setVal("beverage_type", e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      )}

      {form.category === "wellness" && (
        <div className="space-y-3 rounded-xl border border-slate-800/80 bg-charcoal-950/50 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Focus Level (1-10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                placeholder="1 - 10"
                value={form.values.focus_level}
                onChange={(e) => setVal("focus_level", e.target.value)}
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
                value={form.values.stress_level}
                onChange={(e) => setVal("stress_level", e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Energy Level (1-10)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                placeholder="1 - 10"
                value={form.values.energy_level}
                onChange={(e) => setVal("energy_level", e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Mood (e.g. Calm, Alert, Tired)"
              value={form.values.mood}
              onChange={(e) => setVal("mood", e.target.value)}
              className="input-field"
            />
            <input
              type="text"
              placeholder="Habit Tag (e.g. Morning sunlight, Posture break)"
              value={form.values.habit_tag}
              onChange={(e) => setVal("habit_tag", e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      )}

      {/* Optional Notes */}
      <div>
        <label className="mb-1 block text-xs text-slate-400">
          Optional Notes
        </label>
        <textarea
          rows={2}
          placeholder="Context, observations, or timing notes..."
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          className="input-field resize-none"
        />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className="btn-primary px-6">
          <FiSave className="h-4 w-4" />
          {isSubmitting
            ? "Saving..."
            : editingRecord
            ? "Update Record"
            : "Save Record"}
        </button>
      </div>
    </form>
  );
}
