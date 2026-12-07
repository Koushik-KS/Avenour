import { useEffect, useState } from "react";
import {
  FiLock,
  FiLogOut,
  FiSave,
  FiShield,
  FiSliders,
  FiTrash2,
  FiUpload,
  FiUser,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
  StatusBanner,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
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
  useDocumentTitle("Profile");
  const {
    user,
    profile,
    profileLoading,
    profileError,
    refreshProfile,
    triggerGlobalRefresh,
    signOut,
    clearSessionState,
  } = useAvenour();
  const navigate = useNavigate();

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

  // Change password state
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_new_password: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwBanner, setPwBanner] = useState(null);

  // Account deletion state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.personal_info?.name || user?.full_name || "",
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
      share_profile_with_ai: profile.settings?.share_profile_with_ai ?? true,
      share_lifestyle_with_ai:
        profile.settings?.share_lifestyle_with_ai ?? true,
      show_educational_disclaimers:
        profile.settings?.show_educational_disclaimers ?? true,
    });
  }, [profile, user]);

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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setBanner({
        type: "error",
        message: "Full name is required to save your profile.",
      });
      return;
    }

    setSaving(true);
    setBanner(null);

    try {
      await avenourApi.saveProfile({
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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwBanner(null);
    if (pwForm.new_password.length < 8) {
      setPwBanner({
        type: "error",
        message: "New password must be at least 8 characters.",
      });
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_new_password) {
      setPwBanner({
        type: "error",
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setPwSaving(true);
    try {
      await avenourApi.changePassword(pwForm);
      setPwBanner({
        type: "success",
        message: "Password updated successfully.",
      });
      setPwForm({
        current_password: "",
        new_password: "",
        confirm_new_password: "",
      });
    } catch (err) {
      setPwBanner({
        type: "error",
        message: extractApiError(err, "Could not update password."),
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/signin", { replace: true });
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    if (!deletePassword || deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Enter your password and type "DELETE" to confirm.');
      return;
    }

    setDeletingAccount(true);
    try {
      await avenourApi.deleteAccount({
        password: deletePassword,
        confirmation_text: deleteConfirmText,
      });
      clearSessionState();
      navigate("/signup", { replace: true });
    } catch (err) {
      setDeleteError(extractApiError(err, "Account deletion failed."));
    } finally {
      setDeletingAccount(false);
    }
  };

  if (profileLoading) return <LoadingState message="Loading profile & settings..." />;
  if (profileError) return <ErrorState message={profileError} onRetry={refreshProfile} />;

  const heightUnit = formatHeightUnit(form.measurement_units);
  const weightUnit = formatWeightUnit(form.measurement_units);

  return (
    <div className="space-y-6">
      {banner && (
        <StatusBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Personal Information */}
        <section className="glass-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <FiUser className="h-4 w-4 text-cyan-400" />
              <h3 className="text-base font-semibold text-white">
                Personal Information
              </h3>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <FiLogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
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
                  placeholder="Paste image URL or upload"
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Account Email
              </label>
              <input
                type="email"
                readOnly
                value={profile?.email || user?.email || ""}
                className="input-field opacity-70 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Age (optional)
              </label>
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
                Weight ({weightUnit})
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
              Fitness or Lifestyle Goal
            </label>
            <input
              type="text"
              placeholder="e.g. Improve sleep consistency, reduce desk sitting time, and build stamina"
              value={form.personal_goal}
              onChange={(e) =>
                setForm((p) => ({ ...p, personal_goal: e.target.value }))
              }
              className="input-field"
            />
          </div>
        </section>

        {/* Lifestyle Baseline & Preferences */}
        <section className="glass-panel p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <FiSliders className="h-4 w-4 text-cyan-400" />
            <h3 className="text-base font-semibold text-white">
              Lifestyle Baseline & Personal Preferences
            </h3>
          </div>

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
                Typical Sleep Duration (hrs)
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
          </div>

          <div className="space-y-2 rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 text-xs">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold mb-1">
              <FiShield className="h-4 w-4" />
              <span>AI Context & Privacy Preferences</span>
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
              <span>Allow AI Assistant to use my saved profile baseline</span>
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
              <span>Allow AI Assistant to use my logged lifestyle records</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-6">
              <FiSave className="h-4 w-4" />
              {saving ? "Saving Profile..." : "Save Profile & Preferences"}
            </button>
          </div>
        </section>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="glass-panel p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <FiLock className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">Change Password</h3>
        </div>

        {pwBanner && (
          <StatusBanner
            type={pwBanner.type}
            message={pwBanner.message}
            onDismiss={() => setPwBanner(null)}
          />
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={pwForm.current_password}
            onChange={(e) =>
              setPwForm((p) => ({ ...p, current_password: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="password"
            required
            placeholder="New password (min 8 chars)"
            value={pwForm.new_password}
            onChange={(e) =>
              setPwForm((p) => ({ ...p, new_password: e.target.value }))
            }
            className="input-field"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={pwForm.confirm_new_password}
            onChange={(e) =>
              setPwForm((p) => ({ ...p, confirm_new_password: e.target.value }))
            }
            className="input-field"
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={pwSaving} className="btn-secondary">
            <FiLock className="h-4 w-4" />
            {pwSaving ? "Updating Password..." : "Update Password"}
          </button>
        </div>
      </form>

      {/* Danger Zone: Account Deletion */}
      <section className="glass-panel border-red-500/30 bg-red-950/10 p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-red-200">
              Delete Account
            </h3>
            <p className="text-xs text-slate-400">
              Permanently remove your AVENOUR account, profile, lifestyle
              records, body measurements, and saved AI conversations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeletePassword("");
              setDeleteConfirmText("");
              setDeleteDialogOpen(true);
            }}
            className="btn-accent-red shrink-0 text-xs"
          >
            <FiTrash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>

        {deleteDialogOpen && (
          <div className="rounded-xl border border-red-500/40 bg-charcoal-950/90 p-4 space-y-3">
            <p className="text-xs text-red-200">
              Confirm your password and type <strong>DELETE</strong> to remove
              your account permanently.
            </p>
            {deleteError && (
              <p className="text-xs text-red-400">{deleteError}</p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="password"
                placeholder="Enter your password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="input-field"
              />
              <input
                type="text"
                placeholder='Type "DELETE" to confirm'
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={handleDeleteAccount}
                className="btn-accent-red text-xs"
              >
                {deletingAccount ? "Deleting..." : "Confirm Account Deletion"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
