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
import { createOrganGeometries } from "./humanOrgansMesh";
import { createSkeletonGeometries } from "./humanSkeletonMesh";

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

function createFresnelShellMaterial({
  rimColor = "#22d3ee",
  fillColor = "#06b6d4",
  rimPower = 2.1,
  rimIntensity = 1.0,
  fillOpacity = 0.08,
}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRimColor: { value: new THREE.Color(rimColor) },
      uFillColor: { value: new THREE.Color(fillColor) },
      uRimPower: { value: rimPower },
      uRimIntensity: { value: rimIntensity },
      uFillOpacity: { value: fillOpacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uFillColor;
      uniform float uRimPower;
      uniform float uRimIntensity;
      uniform float uFillOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - clamp(abs(dot(normal, viewDir)), 0.0, 1.0), uRimPower);
        vec3 color = mix(uFillColor, uRimColor, fresnel) * (0.45 + fresnel * uRimIntensity);
        float alpha = clamp(uFillOpacity + fresnel * 0.85, 0.0, 0.92);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

function AnatomicalSkeletonGroup({ skeleton, selectedSystem, selectedRegion, xrayMode }) {
  const isMusculo = selectedSystem === "musculoskeletal";
  const isHead = selectedRegion === "head_brain";
  const isChest = selectedRegion === "chest_thorax";
  const isSpine = selectedRegion === "spine_back";
  const isArms = selectedRegion === "upper_limbs" || selectedRegion === "hands";
  const isLegs = selectedRegion === "lower_limbs" || selectedRegion === "feet";

  const boneMaterialProps = (highlighted = false) => ({
    color: highlighted ? "#f7f1e3" : "#ddd3be",
    emissive: highlighted ? "#22d3ee" : "#1e293b",
    emissiveIntensity: highlighted ? 0.28 : 0.06,
    roughness: 0.45,
    metalness: 0.08,
    transparent: xrayMode ? false : true,
    opacity: xrayMode ? 1 : 0.92,
  });

  return (
    <group>
      {/* Skull: Cranium, Maxilla/Mandible, Eye Orbits, Nasal Cavity, Teeth */}
      <group>
        <mesh geometry={skeleton.cranium}>
          <meshStandardMaterial {...boneMaterialProps(isMusculo || isHead)} />
        </mesh>
        <mesh geometry={skeleton.maxillaJaw}>
          <meshStandardMaterial {...boneMaterialProps(isMusculo || isHead)} />
        </mesh>
        {/* Eye Orbits */}
        <mesh position={[-0.024, 0.742, 0.056]} scale={[1.1, 0.88, 0.7]}>
          <sphereGeometry args={[0.015, 14, 14]} />
          <meshStandardMaterial color="#0b1018" roughness={0.9} />
        </mesh>
        <mesh position={[0.024, 0.742, 0.056]} scale={[1.1, 0.88, 0.7]}>
          <sphereGeometry args={[0.015, 14, 14]} />
          <meshStandardMaterial color="#0b1018" roughness={0.9} />
        </mesh>
        {/* Nasal Piriform Aperture */}
        <mesh position={[0, 0.715, 0.066]} scale={[0.7, 1.3, 0.6]}>
          <coneGeometry args={[0.011, 0.022, 6]} />
          <meshStandardMaterial color="#0b1018" roughness={0.9} />
        </mesh>
        {/* Dental Arch (Upper & Lower Teeth hint) */}
        <mesh position={[0, 0.682, 0.058]} rotation={[0.1, 0, 0]}>
          <torusGeometry args={[0.021, 0.0055, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#f1ede4" roughness={0.3} />
        </mesh>
      </group>

      {/* 24 Articulated Vertebrae + Sacrum */}
      <group>
        {Array.from({ length: 22 }).map((_, idx) => {
          const y = 0.625 - idx * 0.027;
          const zCurve =
            idx < 6
              ? -0.022
              : idx < 16
              ? -0.048 - Math.sin(((idx - 6) / 10) * Math.PI) * 0.012
              : -0.042;
          return (
            <mesh key={idx} position={[0, y, zCurve]}>
              <cylinderGeometry args={[0.014, 0.015, 0.018, 12]} />
              <meshStandardMaterial {...boneMaterialProps(isMusculo || isSpine)} />
            </mesh>
          );
        })}
        <mesh geometry={skeleton.sacrum}>
          <meshStandardMaterial {...boneMaterialProps(isMusculo || isSpine)} />
        </mesh>
      </group>

      {/* Sternum, Clavicles, and 10 Pairs of Curved Ribs */}
      <mesh geometry={skeleton.sternum}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isChest)} />
      </mesh>
      <mesh geometry={skeleton.leftClavicle}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isChest)} />
      </mesh>
      <mesh geometry={skeleton.rightClavicle}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isChest)} />
      </mesh>
      {skeleton.ribs.map((ribGeom, idx) => (
        <mesh key={idx} geometry={ribGeom}>
          <meshStandardMaterial {...boneMaterialProps(isMusculo || isChest)} />
        </mesh>
      ))}

      {/* Pelvis */}
      <mesh geometry={skeleton.leftIlium}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.rightIlium}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>

      {/* Upper Limb & Hand Bones */}
      <mesh geometry={skeleton.leftHumerus}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      <mesh geometry={skeleton.rightHumerus}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      <mesh geometry={skeleton.leftRadius}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      <mesh geometry={skeleton.rightRadius}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      <mesh geometry={skeleton.leftUlna}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      <mesh geometry={skeleton.rightUlna}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
      </mesh>
      {skeleton.handBones.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshStandardMaterial {...boneMaterialProps(isMusculo || isArms)} />
        </mesh>
      ))}

      {/* Lower Limb, Patella & Foot Bones */}
      <mesh geometry={skeleton.leftFemur}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.rightFemur}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh position={[-0.098, -0.422, 0.03]}>
        <sphereGeometry args={[0.015, 12, 12]} />
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh position={[0.098, -0.422, 0.03]}>
        <sphereGeometry args={[0.015, 12, 12]} />
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.leftTibia}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.rightTibia}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.leftFibula}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.rightFibula}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.leftFootSkeleton}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
      <mesh geometry={skeleton.rightFootSkeleton}>
        <meshStandardMaterial {...boneMaterialProps(isMusculo || isLegs)} />
      </mesh>
    </group>
  );
}

function AnatomicalOrgansGroup({
  organs,
  selectedSystem,
  selectedRegion,
  onSelectRegion,
}) {
  const heartRef = useRef();
  const lungsRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (heartRef.current) {
      const pulse = 1 + Math.sin(t * 4.2) * 0.04;
      heartRef.current.scale.set(pulse, pulse, pulse);
    }
    if (lungsRef.current) {
      const breath = 1 + Math.sin(t * 1.4) * 0.025;
      lungsRef.current.scale.set(breath, 1 + (breath - 1) * 0.45, breath);
    }
  });

  const isSys = (id) => selectedSystem === id;

  return (
    <group>
      {/* Brain & Spinal Cord (Nervous System) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectRegion?.("head_brain");
        }}
      >
        <mesh geometry={organs.leftBrain}>
          <meshStandardMaterial
            color={isSys("nervous") ? "#38bdf8" : "#67e8f9"}
            emissive={isSys("nervous") ? "#06b6d4" : "#0e7490"}
            emissiveIntensity={isSys("nervous") ? 1.15 : 0.35}
            roughness={0.45}
            transparent
            opacity={0.78}
          />
        </mesh>
        <mesh geometry={organs.rightBrain}>
          <meshStandardMaterial
            color={isSys("nervous") ? "#38bdf8" : "#67e8f9"}
            emissive={isSys("nervous") ? "#06b6d4" : "#0e7490"}
            emissiveIntensity={isSys("nervous") ? 1.15 : 0.35}
            roughness={0.45}
            transparent
            opacity={0.78}
          />
        </mesh>
        <mesh geometry={organs.spinalCord}>
          <meshStandardMaterial
            color={isSys("nervous") ? "#22d3ee" : "#38bdf8"}
            emissive="#06b6d4"
            emissiveIntensity={isSys("nervous") ? 1.35 : 0.35}
          />
        </mesh>
      </group>

      {/* Heart, Aorta, Arteries & Veins (Cardiovascular System) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectRegion?.("chest_thorax");
        }}
      >
        <group ref={heartRef}>
          <mesh geometry={organs.heartBody}>
            <meshStandardMaterial
              color="#c81e2f"
              emissive="#ef4444"
              emissiveIntensity={isSys("cardiovascular") ? 1.05 : 0.22}
              roughness={0.38}
            />
          </mesh>
        </group>
        <mesh geometry={organs.aorticArch}>
          <meshStandardMaterial
            color="#dc2626"
            emissive="#ef4444"
            emissiveIntensity={isSys("cardiovascular") ? 1.1 : 0.25}
            roughness={0.38}
          />
        </mesh>
        {organs.vesselsRed.map((geom, idx) => (
          <mesh key={`art-${idx}`} geometry={geom}>
            <meshStandardMaterial
              color="#dc2626"
              emissive="#ef4444"
              emissiveIntensity={isSys("cardiovascular") ? 1.15 : 0.25}
              roughness={0.4}
            />
          </mesh>
        ))}
        {organs.vesselsBlue.map((geom, idx) => (
          <mesh key={`vein-${idx}`} geometry={geom}>
            <meshStandardMaterial
              color="#0284c7"
              emissive="#22d3ee"
              emissiveIntensity={isSys("cardiovascular") ? 1.0 : 0.25}
              roughness={0.4}
            />
          </mesh>
        ))}
      </group>

      {/* Trachea, Bronchi & Lungs (Respiratory System) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectRegion?.("chest_thorax");
        }}
      >
        <mesh geometry={organs.trachea}>
          <meshStandardMaterial
            color="#d8b8ac"
            emissive={isSys("respiratory") ? "#22d3ee" : "#000000"}
            emissiveIntensity={isSys("respiratory") ? 0.55 : 0}
            roughness={0.5}
          />
        </mesh>
        <mesh geometry={organs.leftBronchus}>
          <meshStandardMaterial color="#d8b8ac" roughness={0.5} />
        </mesh>
        <mesh geometry={organs.rightBronchus}>
          <meshStandardMaterial color="#d8b8ac" roughness={0.5} />
        </mesh>
        <group ref={lungsRef}>
          <mesh geometry={organs.leftLung}>
            <meshStandardMaterial
              color="#e46e78"
              emissive={isSys("respiratory") ? "#22d3ee" : "#be123c"}
              emissiveIntensity={isSys("respiratory") ? 0.65 : 0.14}
              roughness={0.52}
              transparent
              opacity={0.92}
            />
          </mesh>
          <mesh geometry={organs.rightLung}>
            <meshStandardMaterial
              color="#e46e78"
              emissive={isSys("respiratory") ? "#22d3ee" : "#be123c"}
              emissiveIntensity={isSys("respiratory") ? 0.65 : 0.14}
              roughness={0.52}
              transparent
              opacity={0.92}
            />
          </mesh>
        </group>
      </group>

      {/* Liver, Stomach, Large & Small Intestines (Digestive System) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectRegion?.("abdomen_core");
        }}
      >
        <mesh geometry={organs.liver}>
          <meshStandardMaterial
            color="#7f1d1d"
            emissive={isSys("digestive") ? "#ef4444" : "#450a0a"}
            emissiveIntensity={isSys("digestive") ? 0.6 : 0.12}
            roughness={0.35}
          />
        </mesh>
        <mesh geometry={organs.stomach}>
          <meshStandardMaterial
            color="#df937d"
            emissive={isSys("digestive") ? "#22d3ee" : "#7c2d12"}
            emissiveIntensity={isSys("digestive") ? 0.45 : 0.08}
            roughness={0.48}
          />
        </mesh>
        <mesh geometry={organs.largeIntestine}>
          <meshStandardMaterial
            color="#c75d63"
            emissive={isSys("digestive") ? "#22d3ee" : "#4c0519"}
            emissiveIntensity={isSys("digestive") ? 0.45 : 0.1}
            roughness={0.52}
          />
        </mesh>
        <mesh geometry={organs.smallIntestine}>
          <meshStandardMaterial
            color="#e49b8f"
            emissive={isSys("digestive") ? "#22d3ee" : "#7c2d12"}
            emissiveIntensity={isSys("digestive") ? 0.5 : 0.08}
            roughness={0.48}
          />
        </mesh>
      </group>

      {/* Striated Muscle Bundles (Musculoskeletal System) */}
      <group>
        {[
          organs.leftDeltoid,
          organs.rightDeltoid,
          organs.leftBicep,
          organs.rightBicep,
          organs.leftForearmMuscle,
          organs.rightForearmMuscle,
          organs.leftThighMuscle,
          organs.rightThighMuscle,
        ].map((geom, idx) => (
          <mesh key={`musc-${idx}`} geometry={geom}>
            <meshStandardMaterial
              color="#b83b44"
              emissive="#dc2626"
              emissiveIntensity={isSys("musculoskeletal") ? 0.75 : 0.12}
              roughness={0.5}
              transparent
              opacity={isSys("musculoskeletal") ? 0.68 : 0.28}
            />
          </mesh>
        ))}
      </group>

      {/* Endocrine Glands: Pituitary, Thyroid, Pancreas, Adrenals */}
      <group>
        {/* Pituitary */}
        <mesh position={[0, 0.75, 0.018]}>
          <sphereGeometry args={[0.008, 12, 12]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={isSys("endocrine") ? 1.6 : 0.25}
          />
        </mesh>
        {/* Thyroid (Butterfly Gland on Trachea) */}
        <mesh position={[-0.015, 0.562, 0.022]} scale={[1.1, 1.5, 0.8]}>
          <sphereGeometry args={[0.011, 12, 12]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={isSys("endocrine") ? 1.5 : 0.2}
          />
        </mesh>
        <mesh position={[0.015, 0.562, 0.022]} scale={[1.1, 1.5, 0.8]}>
          <sphereGeometry args={[0.011, 12, 12]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={isSys("endocrine") ? 1.5 : 0.2}
          />
        </mesh>
        {/* Pancreas behind stomach */}
        <mesh position={[0.02, 0.228, 0.0]} rotation={[0, 0, 0.2]} scale={[2.2, 0.7, 0.7]}>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={isSys("endocrine") ? 1.4 : 0.2}
          />
        </mesh>
      </group>

      {/* Immune System: Thymus, Spleen & Lymph Node Clusters */}
      <group>
        {/* Thymus */}
        <mesh position={[0, 0.445, 0.036]} scale={[1.2, 1.4, 0.7]}>
          <sphereGeometry args={[0.013, 12, 12]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={isSys("immune") ? 1.6 : 0.25}
          />
        </mesh>
        {/* Spleen */}
        <mesh position={[0.088, 0.275, -0.004]} scale={[0.8, 1.3, 0.9]}>
          <sphereGeometry args={[0.018, 14, 14]} />
          <meshStandardMaterial
            color="#8b5cf6"
            emissive="#34d399"
            emissiveIntensity={isSys("immune") ? 1.4 : 0.2}
          />
        </mesh>
        {/* Cervical, Axillary & Inguinal Lymph Nodes */}
        {[
          [-0.038, 0.58, 0.014],
          [0.038, 0.58, 0.014],
          [-0.16, 0.43, 0.01],
          [0.16, 0.43, 0.01],
          [-0.072, -0.025, 0.032],
          [0.072, -0.025, 0.032],
        ].map((pos, idx) => (
          <mesh key={`ln-${idx}`} position={pos}>
            <sphereGeometry args={[0.0085, 10, 10]} />
            <meshStandardMaterial
              color="#34d399"
              emissive="#10b981"
              emissiveIntensity={isSys("immune") ? 1.7 : 0.25}
            />
          </mesh>
        ))}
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
  const geometries = useMemo(() => createHumanAnatomyGeometries(), []);
  const skeleton = useMemo(() => createSkeletonGeometries(), []);
  const organs = useMemo(() => createOrganGeometries(), []);

  const defaultShellMat = useMemo(
    () =>
      createFresnelShellMaterial({
        rimColor: "#22d3ee",
        fillColor: "#06b6d4",
        rimPower: 2.1,
        rimIntensity: selectedSystem === "integumentary" ? 1.65 : 1.05,
        fillOpacity: selectedSystem === "integumentary" ? 0.16 : 0.06,
      }),
    [selectedSystem]
  );

  const highlightShellMat = useMemo(
    () =>
      createFresnelShellMaterial({
        rimColor: "#67e8f9",
        fillColor: "#22d3ee",
        rimPower: 1.65,
        rimIntensity: 1.8,
        fillOpacity: 0.18,
      }),
    []
  );

  useEffect(() => {
    document.body.style.cursor = hoveredRegion ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredRegion]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(skeleton).forEach((v) =>
        Array.isArray(v) ? v.forEach((g) => g.dispose()) : v.dispose()
      );
      Object.values(organs).forEach((v) =>
        Array.isArray(v) ? v.forEach((g) => g.dispose()) : v.dispose()
      );
      defaultShellMat.dispose();
      highlightShellMat.dispose();
    };
  }, [geometries, skeleton, organs, defaultShellMat, highlightShellMat]);

  const isRegionActive = (regionId) => {
    if (selectedRegion === regionId) return true;
    if (hoveredRegion === regionId) return true;
    if (selectedSystem && REGION_SYSTEM_MAP[regionId]?.includes(selectedSystem)) {
      return true;
    }
    return false;
  };

  const shellMatFor = (regionId) =>
    isRegionActive(regionId) ? highlightShellMat : defaultShellMat;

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
      <ambientLight intensity={0.75} />
      <directionalLight position={[2.8, 4, 4]} intensity={1.45} color="#ffffff" />
      <directionalLight position={[-3, 2, -2]} intensity={0.85} color="#22d3ee" />
      <pointLight position={[0, 0.35, 1.8]} intensity={0.75} color="#e2e8f0" />

      <group position={[0, 0.02, 0]}>
        {/* Detailed Ivory Anatomical Skeleton */}
        <AnatomicalSkeletonGroup
          skeleton={skeleton}
          selectedSystem={selectedSystem}
          selectedRegion={selectedRegion}
          xrayMode={xrayMode}
        />

        {/* Realistic Internal Organs, Vessels & Muscular Fascia */}
        <AnatomicalOrgansGroup
          organs={organs}
          selectedSystem={selectedSystem}
          selectedRegion={selectedRegion}
          onSelectRegion={onSelectRegion}
        />

        {/* Glowing Translucent Cyan Outer Body Silhouette */}
        <mesh
          geometry={geometries.head}
          material={shellMatFor("head_brain")}
          {...bindRegionHandlers("head_brain")}
        />
        <mesh
          geometry={geometries.neckShoulders}
          material={shellMatFor("neck_shoulders")}
          {...bindRegionHandlers("neck_shoulders")}
        />
        <mesh
          geometry={geometries.chestThorax}
          material={shellMatFor("chest_thorax")}
          {...bindRegionHandlers("chest_thorax")}
        />
        <mesh
          geometry={geometries.abdomenCore}
          material={shellMatFor("abdomen_core")}
          {...bindRegionHandlers("abdomen_core")}
        />
        <mesh
          geometry={geometries.pelvis}
          material={shellMatFor("lower_limbs")}
          {...bindRegionHandlers("lower_limbs")}
        />
        <mesh
          geometry={geometries.leftArm}
          material={shellMatFor("upper_limbs")}
          {...bindRegionHandlers("upper_limbs")}
        />
        <mesh
          geometry={geometries.rightArm}
          material={shellMatFor("upper_limbs")}
          {...bindRegionHandlers("upper_limbs")}
        />
        <mesh
          geometry={geometries.leftHand}
          material={shellMatFor("hands")}
          {...bindRegionHandlers("hands")}
        />
        <mesh
          geometry={geometries.rightHand}
          material={shellMatFor("hands")}
          {...bindRegionHandlers("hands")}
        />
        <mesh
          geometry={geometries.leftLeg}
          material={shellMatFor("lower_limbs")}
          {...bindRegionHandlers("lower_limbs")}
        />
        <mesh
          geometry={geometries.rightLeg}
          material={shellMatFor("lower_limbs")}
          {...bindRegionHandlers("lower_limbs")}
        />
        <mesh
          geometry={geometries.leftFoot}
          material={shellMatFor("feet")}
          {...bindRegionHandlers("feet")}
        />
        <mesh
          geometry={geometries.rightFoot}
          material={shellMatFor("feet")}
          {...bindRegionHandlers("feet")}
        />

        {/* Invisible spine back clickable hitbox for Posterior Chain selection */}
        <mesh
          position={[0, 0.25, -0.07]}
          {...bindRegionHandlers("spine_back")}
        >
          <capsuleGeometry args={[0.04, 0.45, 6, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Holographic Pedestal Ring */}
        <mesh position={[0, -0.885, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.36, 48]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.42}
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
        autoRotateSpeed={1.0}
        minDistance={1.05}
        maxDistance={3.6}
        target={[0, 0.05, 0]}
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
    if (len >= 1.05 && len <= 3.6) {
      camera.position.copy(controls.target).add(dir);
      controls.update();
    }
  };

  const handleResetView = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(0, 0.18, 2.35);
    controls.target.set(0, 0.05, 0);
    controls.update();
  };

  const handleCameraPreset = (targetY, zDist) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.set(0, targetY + 0.06, zDist);
    controls.target.set(0, targetY, 0);
    controls.update();
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-b from-[#04070d] via-[#07111c] to-[#04070d] ${
        compact ? "h-72" : "h-[520px]"
      }`}
    >
      <Canvas
        camera={{ position: [0, 0.18, 2.35], fov: 42 }}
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

      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-cyan-500/30 bg-charcoal-950/80 px-3 py-1 text-[11px] text-cyan-300 backdrop-blur">
        <span className="h-2 w-2 rounded-full bg-cyan-400" />
        <span>3D Anatomical Twin</span>
      </div>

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
              title={xrayMode ? "Translucent Bones" : "Full Contrast Anatomy"}
              aria-label="Toggle Anatomy Contrast Mode"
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
                onClick={() => handleCameraPreset(0.05, 2.35)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Full Body
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset(0.4, 1.35)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Thorax & Organs
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset(-0.4, 1.5)}
                className="rounded-lg border border-slate-700/80 bg-charcoal-950/85 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
              >
                Lower Body
              </button>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-charcoal-950/80 px-2.5 py-1 text-[11px] text-slate-400">
              <FiMaximize2 className="h-3 w-3 text-cyan-400" />
              Drag to rotate | Scroll to zoom | Click anatomy
            </span>
          </div>
        </>
      )}
    </div>
  );
}
