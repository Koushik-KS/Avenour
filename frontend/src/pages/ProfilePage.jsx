import { useEffect, useState } from "react";
import {
  FiSave,
  FiShield,
  FiSliders,
  FiUpload,
  FiUser,
} from "react-icons/fi";
import {
  ErrorState,
  LoadingState,
  StatusBanner,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { avenourApi, extractApiError } from "../services/api";
import { formatHeightUnit, formatWeightUnit } from "../utils/formatters";

function toNullableFloat(value) {
  if (value === "" || value === null || value === undefined) return null;
  const num = parseFloat(value);
  return Number.isNaN(num) ? null : num;
}

function toNullableInt(value) {
  if (value === "" || value === null || value === undefined) return null;
  const num = parseInt(value, 10);
  return Number.isNaN(num) ? null : num;
}

export function ProfilePage() {
  const { userId, profile, profileLoading, profileError, refreshProfile, triggerGlobalRefresh } =
    useAvenour();

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "",
    profile_picture: "",
    height: "",
    current_weight: "",
    target_weight: "",
    personal_goal: "",
    activity_level: "",
    occupation_type: "",
    typical_sleep_duration: "",
    fitness_experience: "",
    measurement_units: "metric",
    share_profile_with_ai: true,
    share_lifestyle_with_ai: true,
    show_educational_disclaimers: true,
  });

  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.exists ? profile.personal_info?.name || "" : "",
      age: profile.personal_info?.age ?? "",
      gender: profile.personal_info?.gender || "",
      profile_picture: profile.personal_info?.profile_picture || "",
      height: profile.body_baseline?.height ?? "",
      current_weight: profile.body_baseline?.current_weight ?? "",
      target_weight: profile.body_baseline?.target_weight ?? "",
      personal_goal: profile.body_baseline?.personal_goal || "",
      activity_level: profile.lifestyle_baseline?.activity_level || "",
      occupation_type: profile.lifestyle_baseline?.occupation_type || "",
      typical_sleep_duration:
        profile.lifestyle_baseline?.typical_sleep_duration ?? "",
      fitness_experience: profile.lifestyle_baseline?.fitness_experience || "",
      measurement_units: profile.settings?.measurement_units || "metric",
      share_profile_with_ai:
        profile.settings?.share_profile_with_ai ?? true,
      share_lifestyle_with_ai:
        profile.settings?.share_lifestyle_with_ai ?? true,
      show_educational_disclaimers:
        profile.settings?.show_educational_disclaimers ?? true,
    });
  }, [profile]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setBanner({
        type: "error",
        message: "Profile image must be under 1.2 MB.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, profile_picture: String(reader.result) }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setBanner({
        type: "error",
        message: "Name is required to save your profile.",
      });
      return;
    }

    setSaving(true);
    setBanner(null);

    try {
      await avenourApi.saveProfile({
        user_id: userId,
        personal_info: {
          name: form.name.trim(),
          age: toNullableInt(form.age),
          gender: form.gender.trim() || null,
          profile_picture: form.profile_picture.trim() || null,
        },
        body_baseline: {
          height: toNullableFloat(form.height),
          current_weight: toNullableFloat(form.current_weight),
          target_weight: toNullableFloat(form.target_weight),
          personal_goal: form.personal_goal.trim() || null,
        },
        lifestyle_baseline: {
          activity_level: form.activity_level || null,
          occupation_type: form.occupation_type || null,
          typical_sleep_duration: toNullableFloat(form.typical_sleep_duration),
          fitness_experience: form.fitness_experience || null,
        },
        settings: {
          measurement_units: form.measurement_units,
          share_profile_with_ai: form.share_profile_with_ai,
          share_lifestyle_with_ai: form.share_lifestyle_with_ai,
          show_educational_disclaimers: form.show_educational_disclaimers,
        },
      });
      setBanner({
        type: "success",
        message: "Profile and preferences saved to MongoDB.",
      });
      triggerGlobalRefresh();
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Failed to update profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  if (profileLoading) return <LoadingState message="Loading profile & settings..." />;
  if (profileError) return <ErrorState message={profileError} onRetry={refreshProfile} />;

  const heightUnit = formatHeightUnit(form.measurement_units);
  const weightUnit = formatWeightUnit(form.measurement_units);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {banner && (
        <StatusBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      {/* Personal Information */}
      <section className="glass-panel p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <FiUser className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">
            Personal Information
          </h3>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {form.profile_picture ? (
            <img
              src={form.profile_picture}
              alt="Profile preview"
              className="h-20 w-20 rounded-2xl object-cover border border-cyan-500/40"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-700 bg-charcoal-950 text-cyan-400">
              <FiUser className="h-8 w-8" />
            </div>
          )}

          <div className="flex-1 space-y-2">
            <label className="block text-xs text-slate-400">
              Profile Picture (optional URL or image upload)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                placeholder="Paste image URL or upload below"
                value={form.profile_picture}
                onChange={(e) =>
                  setForm((p) => ({ ...p, profile_picture: e.target.value }))
                }
                className="input-field"
              />
              <label className="btn-secondary cursor-pointer shrink-0">
                <FiUpload className="h-4 w-4" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {form.profile_picture && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, profile_picture: "" }))
                  }
                  className="btn-secondary shrink-0 text-red-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Name *
            </label>
            <input
              type="text"
              required
              placeholder="Enter your name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Age</label>
            <input
              type="number"
              min="1"
              max="120"
              placeholder="e.g. 26"
              value={form.age}
              onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Gender (optional)
            </label>
            <input
              type="text"
              placeholder="Optional"
              value={form.gender}
              onChange={(e) =>
                setForm((p) => ({ ...p, gender: e.target.value }))
              }
              className="input-field"
            />
          </div>
        </div>
      </section>

      {/* Body Baseline */}
      <section className="glass-panel p-6 space-y-4">
        <h3 className="text-base font-semibold text-white border-b border-slate-800 pb-3">
          Body Baseline
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Height ({heightUnit})
            </label>
            <input
              type="number"
              min="1"
              step="0.1"
              placeholder={heightUnit === "cm" ? "e.g. 175" : "e.g. 69"}
              value={form.height}
              onChange={(e) =>
                setForm((p) => ({ ...p, height: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Current Weight ({weightUnit})
            </label>
            <input
              type="number"
              min="1"
              step="0.1"
              placeholder={weightUnit === "kg" ? "e.g. 72" : "e.g. 158"}
              value={form.current_weight}
              onChange={(e) =>
                setForm((p) => ({ ...p, current_weight: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Target Weight ({weightUnit}, optional)
            </label>
            <input
              type="number"
              min="1"
              step="0.1"
              placeholder="Optional"
              value={form.target_weight}
              onChange={(e) =>
                setForm((p) => ({ ...p, target_weight: e.target.value }))
              }
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">
            Personal Goal
          </label>
          <input
            type="text"
            placeholder="e.g. Improve daily posture, sleep consistency, and aerobic endurance"
            value={form.personal_goal}
            onChange={(e) =>
              setForm((p) => ({ ...p, personal_goal: e.target.value }))
            }
            className="input-field"
          />
        </div>
      </section>

      {/* Lifestyle Baseline */}
      <section className="glass-panel p-6 space-y-4">
        <h3 className="text-base font-semibold text-white border-b border-slate-800 pb-3">
          Lifestyle Baseline
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Activity Level
            </label>
            <select
              value={form.activity_level}
              onChange={(e) =>
                setForm((p) => ({ ...p, activity_level: e.target.value }))
              }
              className="input-field"
            >
              <option value="">Select level</option>
              <option value="sedentary">Sedentary</option>
              <option value="lightly_active">Lightly Active</option>
              <option value="moderately_active">Moderately Active</option>
              <option value="very_active">Very Active</option>
              <option value="athlete">Athlete</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Occupation Type
            </label>
            <select
              value={form.occupation_type}
              onChange={(e) =>
                setForm((p) => ({ ...p, occupation_type: e.target.value }))
              }
              className="input-field"
            >
              <option value="">Select occupation</option>
              <option value="desk_based">Desk-Based</option>
              <option value="mixed">Mixed Standing / Sitting</option>
              <option value="standing">Mostly Standing</option>
              <option value="physically_demanding">Physically Demanding</option>
              <option value="remote_flexible">Remote / Flexible</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Typical Sleep Duration (hours)
            </label>
            <input
              type="number"
              min="1"
              max="24"
              step="0.5"
              placeholder="e.g. 7.5"
              value={form.typical_sleep_duration}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  typical_sleep_duration: e.target.value,
                }))
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Fitness Experience
            </label>
            <select
              value={form.fitness_experience}
              onChange={(e) =>
                setForm((p) => ({ ...p, fitness_experience: e.target.value }))
              }
              className="input-field"
            >
              <option value="">Select experience</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>
      </section>

      {/* Settings & Privacy */}
      <section className="glass-panel p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <FiSliders className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">
            Settings & Privacy Preferences
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Measurement Units
            </label>
            <select
              value={form.measurement_units}
              onChange={(e) =>
                setForm((p) => ({ ...p, measurement_units: e.target.value }))
              }
              className="input-field"
            >
              <option value="metric">Metric (cm, kg)</option>
              <option value="imperial">Imperial (in, lbs)</option>
            </select>
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 text-xs">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold mb-1">
              <FiShield className="h-4 w-4" />
              <span>Privacy & AI Context Controls</span>
            </div>
            <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.share_profile_with_ai}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    share_profile_with_ai: e.target.checked,
                  }))
                }
                className="accent-cyan-400"
              />
              <span>Allow AI Assistant to use saved profile baseline</span>
            </label>
            <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.share_lifestyle_with_ai}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    share_lifestyle_with_ai: e.target.checked,
                  }))
                }
                className="accent-cyan-400"
              />
              <span>Allow AI Assistant to use recent lifestyle logs</span>
            </label>
            <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_educational_disclaimers}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    show_educational_disclaimers: e.target.checked,
                  }))
                }
                className="accent-cyan-400"
              />
              <span>Display educational physiology notices</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <FiSave className="h-4 w-4" />
            {saving ? "Saving Profile..." : "Save Profile & Settings"}
          </button>
        </div>
      </section>
    </form>
  );
}
