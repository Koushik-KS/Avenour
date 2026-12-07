export function HumanBodySvg({
  selectedRegion,
  selectedSystem,
  onSelectRegion,
  compact = false,
}) {
  const isRegionActive = (regionId, relatedRegions = []) => {
    if (selectedRegion === regionId) return true;
    if (selectedSystem && relatedRegions.includes(regionId)) return true;
    return false;
  };

  const regionStyle = (regionId, relatedRegions, accent = "cyan") => {
    const active = isRegionActive(regionId, relatedRegions);
    if (active) {
      return accent === "red"
        ? "fill-red-500/35 stroke-red-400 stroke-[2.2]"
        : "fill-cyan-400/35 stroke-cyan-300 stroke-[2.2]";
    }
    return "fill-slate-800/45 stroke-slate-600/70 stroke-[1.3] hover:fill-cyan-500/20 hover:stroke-cyan-400/80";
  };

  return (
    <div className={`relative flex items-center justify-center ${compact ? "h-64" : "h-[460px]"}`}>
      {/* Subtle Holographic Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-4 rounded-2xl border border-cyan-500/15 bg-gradient-to-b from-cyan-500/[0.04] via-transparent to-red-500/[0.04]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(34,211,238,0.12) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      <svg
        viewBox="0 0 260 440"
        className="relative z-10 h-full w-auto drop-shadow-[0_0_20px_rgba(6,182,212,0.18)]"
        role="img"
        aria-label="Interactive Human Digital Twin Anatomical Map"
      >
        {/* Central Spine Axis Line */}
        <line
          x1="130"
          y1="74"
          x2="130"
          y2="235"
          stroke={
            isRegionActive("spine_back", ["nervous", "skeletal", "muscular"])
              ? "#22d3ee"
              : "#334155"
          }
          strokeWidth="3"
          strokeDasharray="4 3"
        />

        {/* Head & Cranial Region */}
        <g
          onClick={() => onSelectRegion?.("head_brain")}
          className="cursor-pointer transition-all"
        >
          <ellipse
            cx="130"
            cy="42"
            rx="24"
            ry="28"
            className={regionStyle(
              "head_brain",
              selectedSystem === "nervous" || selectedSystem === "cardiovascular"
                ? ["head_brain"]
                : [],
              "red"
            )}
          />
          <circle
            cx="130"
            cy="38"
            r="10"
            className="fill-cyan-400/20 stroke-cyan-300/60"
            strokeWidth="1"
          />
        </g>

        {/* Neck & Shoulders */}
        <g
          onClick={() => onSelectRegion?.("neck_shoulders")}
          className="cursor-pointer transition-all"
        >
          <path
            d="M116 70 L144 70 L168 90 L164 106 L96 106 L92 90 Z"
            className={regionStyle(
              "neck_shoulders",
              ["muscular", "nervous", "respiratory"].includes(selectedSystem)
                ? ["neck_shoulders"]
                : [],
              "cyan"
            )}
          />
        </g>

        {/* Chest & Thorax */}
        <g
          onClick={() => onSelectRegion?.("chest_thorax")}
          className="cursor-pointer transition-all"
        >
          <path
            d="M94 108 L166 108 L160 170 L100 170 Z"
            className={regionStyle(
              "chest_thorax",
              ["cardiovascular", "respiratory", "skeletal"].includes(selectedSystem)
                ? ["chest_thorax"]
                : [],
              "red"
            )}
          />
          {/* Heart / Lung stylized markers */}
          <circle cx="139" cy="136" r="9" className="fill-red-500/35 stroke-red-400" strokeWidth="1.2" />
          <ellipse cx="115" cy="135" rx="10" ry="16" className="fill-cyan-400/15 stroke-cyan-300/60" strokeWidth="1" />
          <ellipse cx="145" cy="135" rx="10" ry="16" className="fill-cyan-400/15 stroke-cyan-300/60" strokeWidth="1" />
        </g>

        {/* Abdomen & Digestive Core */}
        <g
          onClick={() => onSelectRegion?.("abdomen_core")}
          className="cursor-pointer transition-all"
        >
          <path
            d="M100 173 L160 173 L156 232 L104 232 Z"
            className={regionStyle(
              "abdomen_core",
              ["digestive", "muscular"].includes(selectedSystem)
                ? ["abdomen_core"]
                : [],
              "cyan"
            )}
          />
        </g>

        {/* Spine & Posterior Chain clickable node */}
        <g
          onClick={() => onSelectRegion?.("spine_back")}
          className="cursor-pointer transition-all"
        >
          <rect
            x="122"
            y="108"
            width="16"
            height="120"
            rx="8"
            className={regionStyle(
              "spine_back",
              ["skeletal", "nervous", "muscular"].includes(selectedSystem)
                ? ["spine_back"]
                : [],
              "cyan"
            )}
          />
        </g>

        {/* Upper Limbs (Left & Right Arms) */}
        <g
          onClick={() => onSelectRegion?.("upper_limbs")}
          className="cursor-pointer transition-all"
        >
          <path
            d="M90 92 L66 112 L52 178 L46 230 L62 232 L72 178 L88 124 Z"
            className={regionStyle(
              "upper_limbs",
              ["muscular", "skeletal", "cardiovascular"].includes(selectedSystem)
                ? ["upper_limbs"]
                : [],
              "red"
            )}
          />
          <path
            d="M170 92 L194 112 L208 178 L214 230 L198 232 L188 178 L172 124 Z"
            className={regionStyle(
              "upper_limbs",
              ["muscular", "skeletal", "cardiovascular"].includes(selectedSystem)
                ? ["upper_limbs"]
                : [],
              "red"
            )}
          />
        </g>

        {/* Lower Limbs (Pelvis + Legs) */}
        <g
          onClick={() => onSelectRegion?.("lower_limbs")}
          className="cursor-pointer transition-all"
        >
          <path
            d="M103 235 L157 235 L162 268 L134 268 L130 250 L126 268 L98 268 Z"
            className={regionStyle(
              "lower_limbs",
              ["muscular", "skeletal", "cardiovascular"].includes(selectedSystem)
                ? ["lower_limbs"]
                : [],
              "cyan"
            )}
          />
          <path
            d="M98 270 L126 270 L120 348 L115 415 L97 415 L98 345 Z"
            className={regionStyle(
              "lower_limbs",
              ["muscular", "skeletal", "cardiovascular"].includes(selectedSystem)
                ? ["lower_limbs"]
                : [],
              "cyan"
            )}
          />
          <path
            d="M134 270 L162 270 L162 345 L163 415 L145 415 L140 348 Z"
            className={regionStyle(
              "lower_limbs",
              ["muscular", "skeletal", "cardiovascular"].includes(selectedSystem)
                ? ["lower_limbs"]
                : [],
              "cyan"
            )}
          />
        </g>
      </svg>
    </div>
  );
}
