import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiEye,
  FiMaximize2,
  FiRefreshCw,
  FiRotateCw,
  FiZoomIn,
  FiZoomOut,
} from "react-icons/fi";
import * as THREE from "three";
import { createHumanAnatomyGeometries } from "./humanAnatomyMesh";

const REGION_SYSTEM_MAP = {
  head_brain: ["nervous", "endocrine", "cardiovascular", "integumentary"],
  neck_shoulders: ["musculoskeletal", "nervous", "respiratory", "endocrine", "immune"],
  chest_thorax: ["cardiovascular", "respiratory", "immune", "musculoskeletal"],
  abdomen_core: ["digestive", "endocrine", "immune", "musculoskeletal"],
  spine_back: ["musculoskeletal", "nervous"],
  upper_limbs: ["musculoskeletal", "cardiovascular", "integumentary"],
  hands: ["musculoskeletal", "nervous", "integumentary"],
  lower_limbs: ["musculoskeletal", "cardiovascular", "integumentary"],
  feet: ["musculoskeletal", "nervous", "integumentary"],
};

function InternalOrganOverlays({ selectedSystem, selectedRegion, xrayMode }) {
  const heartRef = useRef();
  const lungsRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (heartRef.current) {
      const pulse = 1 + Math.sin(t * 4.2) * 0.045;
      heartRef.current.scale.set(pulse, pulse, pulse);
    }
    if (lungsRef.current) {
      const breath = 1 + Math.sin(t * 1.4) * 0.03;
      lungsRef.current.scale.set(breath, 1 + (breath - 1) * 0.5, breath);
    }
  });

  const isSys = (id) => selectedSystem === id;
  const baseOpacity = xrayMode ? 0.85 : 0.45;

  return (
    <group>
      {/* Brain / Cranial Nervous Core */}
      <group position={[0, 0.755, 0.002]}>
        <mesh position={[-0.018, 0, 0]}>
          <sphereGeometry args={[0.032, 20, 20]} />
          <meshStandardMaterial
            color={
              isSys("nervous") || isSys("endocrine") || selectedRegion === "head_brain"
                ? "#22d3ee"
                : "#38bdf8"
            }
            emissive={
              isSys("nervous") || isSys("endocrine") ? "#06b6d4" : "#0e7490"
            }
            emissiveIntensity={isSys("nervous") || isSys("endocrine") ? 1.4 : 0.45}
            transparent
            opacity={baseOpacity}
          />
        </mesh>
        <mesh position={[0.018, 0, 0]}>
          <sphereGeometry args={[0.032, 20, 20]} />
          <meshStandardMaterial
            color={
              isSys("nervous") || isSys("endocrine") || selectedRegion === "head_brain"
                ? "#22d3ee"
                : "#38bdf8"
            }
            emissive={
              isSys("nervous") || isSys("endocrine") ? "#06b6d4" : "#0e7490"
            }
            emissiveIntensity={isSys("nervous") || isSys("endocrine") ? 1.4 : 0.45}
            transparent
            opacity={baseOpacity}
          />
        </mesh>
      </group>

      {/* Cervical & Thoracic/Lumbar Spine Vertebrae */}
      <group>
        {Array.from({ length: 16 }).map((_, idx) => {
          const y = 0.58 - idx * 0.036;
          const active =
            isSys("musculoskeletal") ||
            isSys("nervous") ||
            selectedRegion === "spine_back";
          return (
            <mesh key={idx} position={[0, y, -0.045]}>
              <cylinderGeometry args={[0.016, 0.016, 0.022, 12]} />
              <meshStandardMaterial
                color={active ? "#22d3ee" : "#94a3b8"}
                emissive={active ? "#06b6d4" : "#0f172a"}
                emissiveIntensity={active ? 1.1 : 0.15}
                transparent
                opacity={xrayMode ? 0.9 : 0.55}
              />
            </mesh>
          );
        })}
      </group>

      {/* Heart (Cardiovascular System) */}
      <mesh ref={heartRef} position={[0.025, 0.375, 0.025]}>
        <sphereGeometry args={[0.034, 24, 24]} />
        <meshStandardMaterial
          color={
            isSys("cardiovascular") || selectedRegion === "chest_thorax"
              ? "#ef4444"
              : "#f43f5e"
          }
          emissive="#dc2626"
          emissiveIntensity={isSys("cardiovascular") ? 1.8 : 0.65}
          transparent
          opacity={xrayMode ? 0.95 : 0.72}
        />
      </mesh>

      {/* Lungs (Respiratory System) */}
      <group ref={lungsRef} position={[0, 0.39, 0.005]}>
        <mesh position={[-0.065, 0, 0]} scale={[0.85, 1.45, 0.8]}>
          <sphereGeometry args={[0.052, 20, 20]} />
          <meshStandardMaterial
            color={isSys("respiratory") ? "#22d3ee" : "#38bdf8"}
            emissive="#0891b2"
            emissiveIntensity={isSys("respiratory") ? 1.5 : 0.4}
            transparent
            opacity={isSys("respiratory") ? 0.78 : 0.34}
          />
        </mesh>
        <mesh position={[0.065, 0, 0]} scale={[0.85, 1.45, 0.8]}>
          <sphereGeometry args={[0.052, 20, 20]} />
          <meshStandardMaterial
            color={isSys("respiratory") ? "#22d3ee" : "#38bdf8"}
            emissive="#0891b2"
            emissiveIntensity={isSys("respiratory") ? 1.5 : 0.4}
            transparent
            opacity={isSys("respiratory") ? 0.78 : 0.34}
          />
        </mesh>
      </group>

      {/* Digestive & Endocrine Abdominal Core */}
      <group position={[0, 0.17, 0.015]}>
        <mesh position={[0.015, 0.03, 0]} scale={[1.2, 0.85, 0.75]}>
          <sphereGeometry args={[0.052, 20, 20]} />
          <meshStandardMaterial
            color={
              isSys("digestive") || isSys("endocrine") || isSys("immune")
                ? "#22d3ee"
                : "#0ea5e9"
            }
            emissive="#0891b2"
            emissiveIntensity={
              isSys("digestive") || isSys("endocrine") || isSys("immune")
                ? 1.4
                : 0.3
            }
            transparent
            opacity={
              isSys("digestive") || isSys("endocrine") || isSys("immune")
                ? 0.72
                : 0.28
            }
          />
        </mesh>
        <mesh position={[0, -0.045, 0]} scale={[1.4, 0.9, 0.8]}>
          <torusGeometry args={[0.045, 0.018, 14, 28]} />
          <meshStandardMaterial
            color={isSys("digestive") ? "#22d3ee" : "#38bdf8"}
            emissive="#06b6d4"
            emissiveIntensity={isSys("digestive") ? 1.3 : 0.25}
            transparent
            opacity={isSys("digestive") ? 0.75 : 0.24}
          />
        </mesh>
      </group>
    </group>
  );
}

function HumanBodyScene({
  selectedRegion,
  selectedSystem,
  onSelectRegion,
  autoRotate,
  xrayMode,
  controlsRef,
}) {
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const groupRef = useRef();
  const geometries = useMemo(() => createHumanAnatomyGeometries(), []);

  useEffect(() => {
    document.body.style.cursor = hoveredRegion ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredRegion]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const isRegionActive = (regionId) => {
    if (selectedRegion === regionId) return true;
    if (hoveredRegion === regionId) return true;
    if (selectedSystem && REGION_SYSTEM_MAP[regionId]?.includes(selectedSystem)) {
      return true;
    }
    return false;
  };

  const getRegionMaterialProps = (regionId, accent = "cyan") => {
    const active = isRegionActive(regionId);
    const isExact = selectedRegion === regionId;
    const isRed = accent === "red" || selectedSystem === "cardiovascular" || selectedSystem === "musculoskeletal" || selectedSystem === "integumentary";

    if (active) {
      return {
        color: isRed ? "#fb7185" : "#22d3ee",
        emissive: isRed ? "#e11d48" : "#0891b2",
        emissiveIntensity: isExact ? 0.75 : 0.4,
        roughness: 0.28,
        metalness: 0.15,
        transparent: true,
        opacity: xrayMode ? 0.38 : 0.78,
      };
    }

    return {
      color: "#64748b",
      emissive: "#0f172a",
      emissiveIntensity: 0.12,
      roughness: 0.35,
      metalness: 0.2,
      transparent: true,
      opacity: xrayMode ? 0.24 : 0.68,
    };
  };

  const bindRegionHandlers = (regionId) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelectRegion?.(regionId);
    },
    onPointerOver: (e) => {
      e.stopPropagation();
      setHoveredRegion(regionId);
    },
    onPointerOut: (e) => {
      e.stopPropagation();
      setHoveredRegion((prev) => (prev === regionId ? null : prev));
    },
  });

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 4, 4]} intensity={1.35} color="#f8fafc" />
      <directionalLight position={[-3, 2, -3]} intensity={0.7} color="#22d3ee" />
      <pointLight position={[0, 0.4, 2.2]} intensity={0.85} color="#ef4444" />

      <group ref={groupRef} position={[0, 0.02, 0]}>
        {/* Head & Cranial */}
        <mesh geometry={geometries.head} {...bindRegionHandlers("head_brain")}>
          <meshStandardMaterial {...getRegionMaterialProps("head_brain", "cyan")} />
        </mesh>

        {/* Neck & Shoulders */}
        <mesh
          geometry={geometries.neckShoulders}
          {...bindRegionHandlers("neck_shoulders")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("neck_shoulders", "cyan")}
          />
        </mesh>

        {/* Chest & Thorax */}
        <mesh
          geometry={geometries.chestThorax}
          {...bindRegionHandlers("chest_thorax")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("chest_thorax", "red")}
          />
        </mesh>

        {/* Abdomen & Core */}
        <mesh
          geometry={geometries.abdomenCore}
          {...bindRegionHandlers("abdomen_core")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("abdomen_core", "cyan")}
          />
        </mesh>

        {/* Pelvis / Lower Core */}
        <mesh
          geometry={geometries.pelvis}
          {...bindRegionHandlers("lower_limbs")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("lower_limbs", "cyan")}
          />
        </mesh>

        {/* Spine Interactive Node */}
        <mesh
          position={[0, 0.25, -0.065]}
          {...bindRegionHandlers("spine_back")}
        >
          <capsuleGeometry args={[0.025, 0.45, 8, 14]} />
          <meshStandardMaterial
            {...getRegionMaterialProps("spine_back", "cyan")}
          />
        </mesh>

        {/* Upper Limbs */}
        <mesh
          geometry={geometries.leftArm}
          {...bindRegionHandlers("upper_limbs")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("upper_limbs", "red")}
          />
        </mesh>
        <mesh
          geometry={geometries.rightArm}
          {...bindRegionHandlers("upper_limbs")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("upper_limbs", "red")}
          />
        </mesh>

        {/* Hands */}
        <mesh geometry={geometries.leftHand} {...bindRegionHandlers("hands")}>
          <meshStandardMaterial {...getRegionMaterialProps("hands", "cyan")} />
        </mesh>
        <mesh geometry={geometries.rightHand} {...bindRegionHandlers("hands")}>
          <meshStandardMaterial {...getRegionMaterialProps("hands", "cyan")} />
        </mesh>

        {/* Lower Limbs */}
        <mesh
          geometry={geometries.leftLeg}
          {...bindRegionHandlers("lower_limbs")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("lower_limbs", "cyan")}
          />
        </mesh>
        <mesh
          geometry={geometries.rightLeg}
          {...bindRegionHandlers("lower_limbs")}
        >
          <meshStandardMaterial
            {...getRegionMaterialProps("lower_limbs", "cyan")}
          />
        </mesh>

        {/* Feet */}
        <mesh geometry={geometries.leftFoot} {...bindRegionHandlers("feet")}>
          <meshStandardMaterial {...getRegionMaterialProps("feet", "cyan")} />
        </mesh>
        <mesh geometry={geometries.rightFoot} {...bindRegionHandlers("feet")}>
          <meshStandardMaterial {...getRegionMaterialProps("feet", "cyan")} />
        </mesh>

        {/* Internal Anatomical Organ & Nervous/Spine Overlays */}
        <InternalOrganOverlays
          selectedSystem={selectedSystem}
          selectedRegion={selectedRegion}
          xrayMode={xrayMode}
        />

        {/* Holographic Pedestal Ring */}
        <mesh position={[0, -0.885, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.36, 48]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.89, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.28, 48]} />
          <meshBasicMaterial
            color="#06b6d4"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom
        enableRotate
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        minDistance={1.15}
        maxDistance={3.6}
        target={[0, 0.02, 0]}
      />
    </>
  );
}

export function HumanDigitalTwin3D({
  selectedRegion,
  selectedSystem,
  onSelectRegion,
  compact = false,
}) {
  const controlsRef = useRef();
  const [autoRotate, setAutoRotate] = useState(compact);
  const [xrayMode, setXrayMode] = useState(true);

  const handleZoom = (factor) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object;
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
    dir.multiplyScalar(factor);
    const len = dir.length();
    if (len >= 1.15 && len <= 3.6) {
      camera.position.copy(controls.target).add(dir);
      controls.update();
    }
  };

  const handleResetView = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(0, 0.15, 2.35);
    controls.target.set(0, 0.02, 0);
    controls.update();
  };

  const handleCameraPreset = (targetY, zDist) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(0, targetY + 0.08, zDist);
    controls.target.set(0, targetY, 0);
    controls.update();
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-b from-charcoal-950 via-charcoal-900 to-charcoal-950 ${
        compact ? "h-72" : "h-[500px]"
      }`}
    >
      <Canvas
        camera={{ position: [0, 0.15, 2.35], fov: 42 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <HumanBodyScene
          selectedRegion={selectedRegion}
          selectedSystem={selectedSystem}
          onSelectRegion={onSelectRegion}
          autoRotate={autoRotate}
          xrayMode={xrayMode}
          controlsRef={controlsRef}
        />
      </Canvas>

      {/* Top Left Mode Badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-cyan-500/30 bg-charcoal-950/80 px-3 py-1 text-[11px] text-cyan-300 backdrop-blur">
        <span className="h-2 w-2 rounded-full bg-cyan-400" />
        <span>3D Anatomical Twin</span>
      </div>

      {/* Interactive Controls Overlay */}
      {!compact && (
        <>
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => handleZoom(0.84)}
              title="Zoom In"
              aria-label="Zoom In"
              className="rounded-xl border border-slate-700/80 bg-charcoal-950/85 p-2 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition"
            >
              <FiZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1.18)}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="rounded-xl border border-slate-700/80 bg-charcoal-950/85 p-2 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition"
            >
              <FiZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              title={autoRotate ? "Pause Auto-Rotate" : "Auto-Rotate"}
              aria-label="Toggle Auto-Rotate"
              className={`rounded-xl border p-2 transition ${
                autoRotate
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                  : "border-slate-700/80 bg-charcoal-950/85 text-slate-200 hover:border-cyan-400"
              }`}
            >
              <FiRotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setXrayMode((v) => !v)}
              title={xrayMode ? "Solid Surface Mode" : "Anatomical X-Ray Mode"}
              aria-label="Toggle Anatomical X-Ray Mode"
              className={`rounded-xl border p-2 transition ${
                xrayMode
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                  : "border-slate-700/80 bg-charcoal-950/85 text-slate-200 hover:border-cyan-400"
              }`}
            >
              <FiEye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset Camera"
              aria-label="Reset Camera"
              className="rounded-xl border border-slate-700/80 bg-charcoal-950/85 p-2 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition"
            >
              <FiRefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => handleCameraPreset(0.02, 2.35)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Full Body
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset(0.42, 1.45)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Upper Body
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset(-0.42, 1.5)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Lower Body
              </button>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-charcoal-950/80 px-2.5 py-1 text-[11px] text-slate-400">
              <FiMaximize2 className="h-3 w-3 text-cyan-400" />
              Drag to rotate | Scroll to zoom | Click region
            </span>
          </div>
        </>
      )}
    </div>
  );
}
