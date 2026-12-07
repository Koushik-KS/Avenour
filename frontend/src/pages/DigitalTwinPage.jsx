import { useEffect, useState } from "react";
import { FiInfo, FiLayers, FiMapPin, FiUser } from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { HumanBodySvg } from "../features/digital-twin/HumanBodySvg";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatHeightUnit,
  formatLabel,
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
} from "../utils/formatters";

export function DigitalTwinPage() {
  const { userId, profile, refreshTick } = useAvenour();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRegionId, setSelectedRegionId] = useState("chest_thorax");
  const [selectedSystemId, setSelectedSystemId] = useState("cardiovascular");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await avenourApi.getBodySystems(userId);
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to load Digital Twin data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userId, refreshTick]);

  if (loading) return <LoadingState message="Synchronizing Human Digital Twin..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const regions = data?.regions || [];
  const systems = data?.systems || [];

  const activeRegion =
    regions.find((r) => r.id === selectedRegionId) || regions[0];
  const activeSystem =
    systems.find((s) => s.id === selectedSystemId) || systems[0];

  const handleSelectRegion = (regionId) => {
    setSelectedRegionId(regionId);
    const matchedRegion = regions.find((r) => r.id === regionId);
    if (matchedRegion?.primary_systems?.length) {
      setSelectedSystemId(matchedRegion.primary_systems[0]);
    }
  };

  const handleSelectSystem = (systemId) => {
    setSelectedSystemId(systemId);
    const matchedSys = systems.find((s) => s.id === systemId);
    if (matchedSys?.related_body_regions?.length) {
      setSelectedRegionId(matchedSys.related_body_regions[0]);
    }
  };

  const units = profile?.settings?.measurement_units || "metric";
  const bodyBaseline = profile?.body_baseline || {};
  const lifestyleBaseline = profile?.lifestyle_baseline || {};

  return (
    <div className="space-y-6">
      {/* Educational Transparency Banner */}
      <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <p className="text-xs leading-relaxed text-slate-300">
          {data?.disclaimer}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive Body Map */}
        <div className="glass-panel p-6 xl:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-semibold text-white">
                Interactive Body Map
              </h3>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300">
                {data?.days_logged || 0} day(s) logged
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Click an anatomical region on the model or select a body system to
              inspect related physiology and your saved lifestyle context.
            </p>
          </div>

          <HumanBodySvg
            selectedRegion={selectedRegionId}
            selectedSystem={selectedSystemId}
            onSelectRegion={handleSelectRegion}
          />

          {/* Quick Region Pills */}
          <div className="mt-4 pt-4 border-t border-slate-800/80">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">
              Body Regions
            </p>
            <div className="flex flex-wrap gap-2">
              {regions.map((region) => (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => handleSelectRegion(region.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    selectedRegionId === region.id
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/60"
                      : "bg-charcoal-950/70 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {region.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="space-y-6 xl:col-span-7">
          {/* System Selector */}
          <div className="glass-panel p-5">
            <div className="flex items-center gap-2 mb-3">
              <FiLayers className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Select Body System
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {systems.map((sys) => {
                const isSelected = sys.id === selectedSystemId;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => handleSelectSystem(sys.id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                      isSelected
                        ? sys.accent === "red"
                          ? "border-red-400/60 bg-red-500/15 text-red-200 shadow-glowRed"
                          : "border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-glowCyan"
                        : "border-slate-800 bg-charcoal-950/70 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <SystemIcon
                      systemId={sys.id}
                      className={`h-4 w-4 shrink-0 ${
                        sys.accent === "red" ? "text-red-400" : "text-cyan-400"
                      }`}
                    />
                    <span className="truncate">{sys.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Region + System Breakdown */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {activeRegion && (
              <div className="glass-panel p-5 space-y-3">
                <div className="flex items-center gap-2 text-cyan-300">
                  <FiMapPin className="h-4 w-4" />
                  <h4 className="text-sm font-semibold">
                    Selected Region: {activeRegion.name}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {activeRegion.summary}
                </p>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                    Relevant Lifestyle Factors
                  </p>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {activeRegion.relevant_factors.map((factor) => (
                      <li key={factor} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                        <span>{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeSystem && (
              <div className="glass-panel p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <SystemIcon
                    systemId={activeSystem.id}
                    className={`h-4 w-4 ${
                      activeSystem.accent === "red"
                        ? "text-red-400"
                        : "text-cyan-400"
                    }`}
                  />
                  <h4 className="text-sm font-semibold text-white">
                    {activeSystem.name}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {activeSystem.basic_function}
                </p>
                <p className="text-xs leading-relaxed text-slate-400 border-t border-slate-800/80 pt-2.5">
                  {activeSystem.educational_explanation}
                </p>
              </div>
            )}
          </div>

          {/* Connected Saved Profile & Lifestyle Context */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FiUser className="h-4 w-4 text-cyan-400" />
                <h4 className="text-sm font-semibold text-white">
                  Connected Profile & Logged Lifestyle Context
                </h4>
              </div>
              <div className="flex gap-2">
                <Link to="/lifestyle" className="text-xs text-cyan-400 hover:underline">
                  Log Lifestyle Data
                </Link>
                <span className="text-slate-600">|</span>
                <Link to="/profile" className="text-xs text-cyan-400 hover:underline">
                  Edit Profile
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[11px] text-slate-400">Height</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMetric(bodyBaseline.height, formatHeightUnit(units))}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[11px] text-slate-400">Current Weight</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMetric(
                    bodyBaseline.current_weight,
                    formatWeightUnit(units)
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[11px] text-slate-400">Activity Baseline</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatLabel(lifestyleBaseline.activity_level)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[11px] text-slate-400">Occupation</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatLabel(lifestyleBaseline.occupation_type)}
                </p>
              </div>
            </div>

            {activeSystem && (
              <div className="rounded-xl border border-slate-800/90 bg-charcoal-950/60 p-4">
                <p className="text-xs font-medium text-cyan-300 mb-2">
                  Saved Lifestyle Metrics Related to {activeSystem.name}
                </p>
                {activeSystem.saved_lifestyle_data?.available ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Object.entries(
                      activeSystem.saved_lifestyle_data.metrics || {}
                    ).map(([key, val]) => {
                      let displayVal = "Unavailable";
                      if (Array.isArray(val)) {
                        displayVal = val.length ? val.join(", ") : "Unavailable";
                      } else if (key.includes("sitting")) {
                        displayVal = formatMinutesToHours(val);
                      } else if (val !== null && val !== undefined) {
                        displayVal = String(val);
                      }
                      return (
                        <div key={key}>
                          <p className="text-[11px] text-slate-400">
                            {formatLabel(key)}
                          </p>
                          <p className="text-xs font-semibold text-slate-100 mt-0.5">
                            {displayVal}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    No saved lifestyle metrics are currently logged for this
                    system. Visit{" "}
                    <Link to="/lifestyle" className="text-cyan-400 hover:underline">
                      Lifestyle Integration
                    </Link>{" "}
                    to record your daily habits.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
