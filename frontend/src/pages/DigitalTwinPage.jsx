import { useEffect, useState } from "react";
import { FiActivity, FiInfo, FiLayers, FiMapPin, FiUser } from "react-icons/fi";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../components/common/StateFeedback";
import { SystemIcon } from "../components/common/SystemIcon";
import { useAvenour } from "../context/AvenourContext";
import { HumanDigitalTwin3D } from "../features/digital-twin/HumanDigitalTwin3D";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";
import {
  formatHeightUnit,
  formatLabel,
  formatMetric,
  formatMinutesToHours,
  formatWeightUnit,
} from "../utils/formatters";

function calculateBmiIndicator(height, weight, units) {
  if (!height || !weight || height <= 0 || weight <= 0) return null;
  let heightMeters = height / 100;
  let weightKg = weight;
  if (units === "imperial") {
    heightMeters = height * 0.0254;
    weightKg = weight * 0.45359237;
  }
  const bmi = weightKg / (heightMeters * heightMeters);
  return Number.isFinite(bmi) ? bmi.toFixed(1) : null;
}

export function DigitalTwinPage() {
  useDocumentTitle("Human Digital Twin");
  const { refreshTick } = useAvenour();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRegionId, setSelectedRegionId] = useState("chest_thorax");
  const [selectedSystemId, setSelectedSystemId] = useState("cardiovascular");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await avenourApi.getBodySystems();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, "Failed to load 3D Human Digital Twin data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTick]);

  if (loading) return <LoadingState message="Loading 3D Human Digital Twin..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const regions = data?.regions || [];
  const systems = data?.systems || [];
  const profileCtx = data?.profile_context || {};
  const bodyBaseline = profileCtx.body_baseline || {};
  const units = profileCtx.measurement_units || "metric";
  const aggregates = data?.aggregates || {};
  const latestImpact = data?.latest_impact_summary;

  const bmiIndicator = calculateBmiIndicator(
    bodyBaseline.height,
    bodyBaseline.current_weight,
    units
  );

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

  return (
    <div className="space-y-6">
      <div className="glass-panel border-cyan-500/30 bg-cyan-950/15 p-4 flex items-start gap-3">
        <FiInfo className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
        <p className="text-xs leading-relaxed text-slate-300">
          {data?.disclaimer}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive 3D Human Digital Twin */}
        <div className="glass-panel p-5 xl:col-span-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Interactive 3D Digital Twin
              </h3>
              <p className="text-xs text-slate-400">
                Rotate, zoom, or click anatomical regions
              </p>
            </div>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300">
              {data?.days_logged || 0} day(s) logged
            </span>
          </div>

          <HumanDigitalTwin3D
            selectedRegion={selectedRegionId}
            selectedSystem={selectedSystemId}
            onSelectRegion={handleSelectRegion}
          />

          <div className="pt-2 border-t border-slate-800/80">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">
              Anatomical Regions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {regions.map((region) => (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => handleSelectRegion(region.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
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

        {/* Personalized Data & System Inspector */}
        <div className="space-y-6 xl:col-span-7">
          {/* Body Systems Selector */}
          <div className="glass-panel p-5">
            <div className="flex items-center gap-2 mb-3">
              <FiLayers className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Highlight Body System (8 Physiological Systems)
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {systems.map((sys) => {
                const isSelected = sys.id === selectedSystemId;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => handleSelectSystem(sys.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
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
                    <span className="truncate">{sys.name.replace(" System", "")}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region + System Educational Details */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {activeRegion && (
              <div className="glass-panel p-5 space-y-3">
                <div className="flex items-center gap-2 text-cyan-300">
                  <FiMapPin className="h-4 w-4" />
                  <h4 className="text-sm font-semibold">
                    Region: {activeRegion.name}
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
                    {activeSystem.name} (Educational)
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

          {/* Recorded Personal Data & Calculated Indicators */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FiUser className="h-4 w-4 text-cyan-400" />
                <h4 className="text-sm font-semibold text-white">
                  Recorded Measurements, Indicators & Lifestyle Context
                </h4>
              </div>
              <div className="flex gap-2 text-xs">
                <Link to="/lifestyle" className="text-cyan-400 hover:underline">
                  Log Lifestyle
                </Link>
                <span className="text-slate-600">|</span>
                <Link to="/evolution" className="text-cyan-400 hover:underline">
                  Add Measurement
                </Link>
                <span className="text-slate-600">|</span>
                <Link to="/profile" className="text-cyan-400 hover:underline">
                  Profile
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[10px] uppercase text-slate-400">
                  Recorded Height
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMetric(bodyBaseline.height, formatHeightUnit(units))}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[10px] uppercase text-slate-400">
                  Recorded Weight
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMetric(
                    bodyBaseline.current_weight,
                    formatWeightUnit(units)
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[10px] uppercase text-cyan-400">
                  Calculated BMI Indicator
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {bmiIndicator ? `${bmiIndicator} kg/m2` : "Unavailable"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/70 p-3">
                <p className="text-[10px] uppercase text-slate-400">
                  Avg Sleep / Steps
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMetric(aggregates.avg_sleep_hours, "h")} /{" "}
                  {formatMetric(aggregates.avg_steps, "", 0)}
                </p>
              </div>
            </div>

            {activeSystem && (
              <div className="rounded-xl border border-slate-800/90 bg-charcoal-950/60 p-4 space-y-2">
                <p className="text-xs font-medium text-cyan-300">
                  Saved Lifestyle Metrics Linked to {activeSystem.name}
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
                    No recorded lifestyle metrics yet for this system. Unrecorded
                    metrics remain unavailable rather than estimated.
                  </p>
                )}
              </div>
            )}

            {latestImpact && (
              <div className="rounded-xl border border-slate-800 bg-charcoal-950/60 p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 text-red-400 font-semibold">
                  <FiActivity className="h-3.5 w-3.5" />
                  <span>Latest Body Impact Summary</span>
                </div>
                {latestImpact.positive_habits?.map((h) => (
                  <p key={h} className="text-slate-300">
                    {h}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
