import * as THREE from "three";
import { buildLimbGeometry, buildLoftedAnatomyGeometry } from "./humanAnatomyMesh.js";

function tubeFromPts(points, radius, tubularSegments = 24, radialSegments = 10) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Create realistic anatomical internal organs, vascular vessels, nervous tracts,
 * and striated muscle bundles matching the reference illustration.
 */
export function createOrganGeometries() {
  // Heart & Aortic Arch (Cardiovascular)
  const heartBody = buildLoftedAnatomyGeometry(
    [
      { y: 0.34, rx: 0.014, rz: 0.014, cx: 0.032, cz: 0.035 },
      { y: 0.368, rx: 0.034, rz: 0.032, cx: 0.022, cz: 0.03, frontPull: 0.008 },
      { y: 0.398, rx: 0.038, rz: 0.034, cx: 0.014, cz: 0.026, frontPull: 0.006 },
      { y: 0.422, rx: 0.026, rz: 0.024, cx: 0.01, cz: 0.022 },
    ],
    20
  );

  const aorticArch = tubeFromPts(
    [
      [0.01, 0.415, 0.024],
      [0.014, 0.452, 0.02],
      [0.0, 0.464, 0.005],
      [-0.01, 0.44, -0.015],
      [-0.008, 0.25, -0.02],
      [-0.005, 0.04, -0.015],
    ],
    0.0095,
    30,
    10
  );

  // Arterial & Venous vascular trees (neck, arms, legs)
  const vesselsRed = [
    // Carotids
    tubeFromPts([[0.012, 0.455, 0.015], [0.022, 0.56, 0.006], [0.025, 0.65, 0.005]], 0.0042, 14, 8),
    tubeFromPts([[-0.012, 0.455, 0.012], [-0.022, 0.56, 0.006], [-0.025, 0.65, 0.005]], 0.0042, 14, 8),
    // Subclavian -> Brachial -> Radial arteries
    tubeFromPts([[0.015, 0.455, 0.01], [0.14, 0.468, 0.005], [0.225, 0.41, 0.0], [0.27, 0.21, 0.004], [0.305, 0.02, 0.016]], 0.004, 24, 8),
    tubeFromPts([[-0.015, 0.455, 0.01], [-0.14, 0.468, 0.005], [-0.225, 0.41, 0.0], [-0.27, 0.21, 0.004], [-0.305, 0.02, 0.016]], 0.004, 24, 8),
    // Iliac -> Femoral -> Tibial arteries
    tubeFromPts([[-0.005, 0.04, -0.01], [0.055, -0.02, 0.01], [0.09, -0.22, 0.016], [0.095, -0.58, 0.008], [0.095, -0.82, 0.02]], 0.0045, 24, 8),
    tubeFromPts([[-0.005, 0.04, -0.01], [-0.055, -0.02, 0.01], [-0.09, -0.22, 0.016], [-0.095, -0.58, 0.008], [-0.095, -0.82, 0.02]], 0.0045, 24, 8),
  ];

  const vesselsBlue = [
    // Superior Vena Cava & Jugulars
    tubeFromPts([[0.026, 0.415, 0.02], [0.032, 0.48, 0.014], [0.032, 0.57, 0.01], [0.032, 0.65, 0.008]], 0.0048, 16, 8),
    tubeFromPts([[0.026, 0.415, 0.02], [-0.02, 0.475, 0.012], [-0.032, 0.57, 0.01], [-0.032, 0.65, 0.008]], 0.0048, 16, 8),
    // Arm veins
    tubeFromPts([[0.03, 0.46, 0.014], [0.145, 0.458, 0.008], [0.245, 0.34, 0.01], [0.288, 0.16, 0.014], [0.312, 0.02, 0.022]], 0.0036, 20, 8),
    tubeFromPts([[-0.02, 0.46, 0.014], [-0.145, 0.458, 0.008], [-0.245, 0.34, 0.01], [-0.288, 0.16, 0.014], [-0.312, 0.02, 0.022]], 0.0036, 20, 8),
    // Leg veins
    tubeFromPts([[0.012, 0.04, -0.005], [0.064, -0.025, 0.014], [0.102, -0.24, 0.018], [0.104, -0.6, 0.01]], 0.004, 20, 8),
    tubeFromPts([[0.012, 0.04, -0.005], [-0.064, -0.025, 0.014], [-0.102, -0.24, 0.018], [-0.104, -0.6, 0.01]], 0.004, 20, 8),
  ];

  // Respiratory: Trachea + Bronchi + Sculpted Lungs
  const trachea = tubeFromPts(
    [
      [0, 0.605, 0.012],
      [0, 0.51, 0.014],
      [0, 0.445, 0.01],
    ],
    0.011,
    14,
    12
  );
  const leftBronchus = tubeFromPts([[0, 0.445, 0.01], [0.05, 0.418, 0.004]], 0.0075, 8, 8);
  const rightBronchus = tubeFromPts([[0, 0.445, 0.01], [-0.05, 0.422, 0.004]], 0.0075, 8, 8);

  const makeLung = (side) =>
    buildLoftedAnatomyGeometry(
      [
        { y: 0.31, rx: 0.056, rz: 0.056, cx: side * 0.072, cz: 0.005, frontPull: 0.01 },
        { y: 0.36, rx: 0.06, rz: 0.062, cx: side * 0.07, cz: 0.008, frontPull: 0.014 },
        { y: 0.415, rx: 0.052, rz: 0.056, cx: side * 0.064, cz: 0.006, frontPull: 0.01 },
        { y: 0.465, rx: 0.036, rz: 0.04, cx: side * 0.052, cz: 0.002 },
        { y: 0.486, rx: 0.018, rz: 0.022, cx: side * 0.044, cz: 0.0 },
      ],
      20
    );

  // Digestive: Liver + Stomach + Haustrated Large Intestine + Coiled Small Intestine
  const liver = buildLoftedAnatomyGeometry(
    [
      { y: 0.228, rx: 0.038, rz: 0.034, cx: -0.055, cz: 0.026 },
      { y: 0.258, rx: 0.072, rz: 0.05, cx: -0.032, cz: 0.024, frontPull: 0.012 },
      { y: 0.288, rx: 0.068, rz: 0.046, cx: -0.038, cz: 0.018, frontPull: 0.01 },
      { y: 0.305, rx: 0.042, rz: 0.034, cx: -0.048, cz: 0.012 },
    ],
    20
  );

  const stomach = tubeFromPts(
    [
      [0.012, 0.298, 0.01],
      [0.056, 0.275, 0.028],
      [0.062, 0.236, 0.034],
      [0.025, 0.22, 0.028],
      [-0.012, 0.232, 0.018],
    ],
    0.026,
    24,
    14
  );

  // Haustrated Large Intestine frame (cecum -> ascending -> transverse -> descending -> sigmoid)
  const colonCurvePts = [
    [-0.078, 0.075, 0.024],
    [-0.084, 0.14, 0.022],
    [-0.078, 0.195, 0.028],
    [-0.02, 0.205, 0.038],
    [0.045, 0.2, 0.036],
    [0.082, 0.185, 0.024],
    [0.082, 0.12, 0.02],
    [0.072, 0.068, 0.018],
    [0.024, 0.045, 0.01],
    [0.0, 0.005, -0.005],
  ];
  const largeIntestine = tubeFromPts(colonCurvePts, 0.018, 48, 12);

  // Coiled Small Intestine inside the colon frame
  const smallIntestinePts = [];
  const coilSteps = 56;
  for (let i = 0; i <= coilSteps; i += 1) {
    const t = i / coilSteps;
    const y = 0.175 - t * 0.115;
    const x = Math.sin(t * Math.PI * 9) * 0.046 + Math.cos(t * Math.PI * 4) * 0.01;
    const z = 0.022 + Math.cos(t * Math.PI * 7) * 0.016;
    smallIntestinePts.push([x, y, z]);
  }
  const smallIntestine = tubeFromPts(smallIntestinePts, 0.0105, 80, 10);

  // Nervous: Brain hemispheres + Spinal cord + Brachial/Sciatic nerves
  const makeBrainLobe = (side) =>
    buildLoftedAnatomyGeometry(
      [
        { y: 0.745, rx: 0.025, rz: 0.048, cx: side * 0.024, cz: -0.006 },
        { y: 0.78, rx: 0.03, rz: 0.056, cx: side * 0.026, cz: -0.008 },
        { y: 0.818, rx: 0.028, rz: 0.052, cx: side * 0.024, cz: -0.009 },
        { y: 0.844, rx: 0.018, rz: 0.036, cx: side * 0.018, cz: -0.01 },
      ],
      18
    );

  const spinalCord = tubeFromPts(
    [
      [0, 0.72, -0.018],
      [0, 0.56, -0.032],
      [0, 0.36, -0.042],
      [0, 0.15, -0.038],
      [0, 0.0, -0.042],
    ],
    0.006,
    24,
    8
  );

  // Muscular Fascia Bundles (visible striated muscle accents on shoulders/arms/thighs)
  const makeShoulderMuscle = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.175, y: 0.485, z: -0.002, rx: 0.028, rz: 0.032 },
        { x: side * 0.215, y: 0.45, z: -0.004, rx: 0.035, rz: 0.038 },
        { x: side * 0.24, y: 0.385, z: -0.004, rx: 0.024, rz: 0.026 },
      ],
      14
    );

  const makeBicepBundle = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.232, y: 0.41, z: 0.004, rx: 0.02, rz: 0.022 },
        { x: side * 0.252, y: 0.31, z: 0.006, rx: 0.024, rz: 0.025 },
        { x: side * 0.27, y: 0.22, z: 0.002, rx: 0.015, rz: 0.016 },
      ],
      12
    );

  const makeForearmBundle = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.28, y: 0.2, z: 0.002, rx: 0.022, rz: 0.022 },
        { x: side * 0.294, y: 0.12, z: 0.012, rx: 0.02, rz: 0.019 },
        { x: side * 0.308, y: 0.03, z: 0.02, rx: 0.012, rz: 0.012 },
      ],
      12
    );

  const makeThighBundle = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.105, y: -0.06, z: 0.012, rx: 0.044, rz: 0.046 },
        { x: side * 0.102, y: -0.2, z: 0.014, rx: 0.042, rz: 0.044 },
        { x: side * 0.098, y: -0.37, z: 0.01, rx: 0.028, rz: 0.03 },
      ],
      14
    );

  return {
    heartBody,
    aorticArch,
    vesselsRed,
    vesselsBlue,
    trachea,
    leftBronchus,
    rightBronchus,
    leftLung: makeLung(-1),
    rightLung: makeLung(1),
    liver,
    stomach,
    largeIntestine,
    smallIntestine,
    leftBrain: makeBrainLobe(-1),
    rightBrain: makeBrainLobe(1),
    spinalCord,
    leftDeltoid: makeShoulderMuscle(-1),
    rightDeltoid: makeShoulderMuscle(1),
    leftBicep: makeBicepBundle(-1),
    rightBicep: makeBicepBundle(1),
    leftForearmMuscle: makeForearmBundle(-1),
    rightForearmMuscle: makeForearmBundle(1),
    leftThighMuscle: makeThighBundle(-1),
    rightThighMuscle: makeThighBundle(1),
  };
}
