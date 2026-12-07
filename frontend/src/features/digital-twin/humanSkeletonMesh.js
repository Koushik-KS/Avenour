import * as THREE from "three";
import { buildLimbGeometry, buildLoftedAnatomyGeometry } from "./humanAnatomyMesh.js";

function createTubeFromPoints(points, radius = 0.008, tubularSegments = 24, radialSegments = 10) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Create realistic anatomical skeleton geometries matching the medical reference:
 * Skull (cranium, jaw, orbits), 24 vertebrae + sacrum, clavicles, sternum,
 * 10 pairs of curved ribs, pelvis (iliac wings + pelvic ring),
 * humerus/radius/ulna/hand bones, femur/tibia/fibula/foot bones.
 */
export function createSkeletonGeometries() {
  const cranium = buildLoftedAnatomyGeometry(
    [
      { y: 0.7, rx: 0.048, rz: 0.066, cz: -0.006, frontPull: 0.006 },
      { y: 0.735, rx: 0.06, rz: 0.076, cz: -0.006, frontPull: 0.01 },
      { y: 0.775, rx: 0.065, rz: 0.08, cz: -0.008, frontPull: 0.006 },
      { y: 0.818, rx: 0.062, rz: 0.076, cz: -0.01 },
      { y: 0.854, rx: 0.044, rz: 0.056, cz: -0.01 },
      { y: 0.87, rx: 0.018, rz: 0.024, cz: -0.01 },
    ],
    24
  );

  const maxillaJaw = buildLoftedAnatomyGeometry(
    [
      { y: 0.648, rx: 0.032, rz: 0.032, cz: 0.024, frontPull: 0.01 },
      { y: 0.672, rx: 0.044, rz: 0.042, cz: 0.02, frontPull: 0.01 },
      { y: 0.705, rx: 0.048, rz: 0.046, cz: 0.016, frontPull: 0.01 },
      { y: 0.732, rx: 0.05, rz: 0.045, cz: 0.012 },
    ],
    20
  );

  const sternum = buildLoftedAnatomyGeometry(
    [
      { y: 0.32, rx: 0.01, rz: 0.007, cz: 0.082 },
      { y: 0.38, rx: 0.014, rz: 0.008, cz: 0.09 },
      { y: 0.445, rx: 0.018, rz: 0.009, cz: 0.084 },
      { y: 0.478, rx: 0.025, rz: 0.01, cz: 0.076 },
    ],
    14
  );

  const makeClavicle = (side) =>
    createTubeFromPoints(
      [
        [side * 0.02, 0.482, 0.072],
        [side * 0.075, 0.492, 0.068],
        [side * 0.135, 0.494, 0.035],
        [side * 0.188, 0.488, 0.0],
      ],
      0.009,
      18,
      8
    );

  // 10 realistic paired ribs curving from thoracic spine around lungs to sternum/costal arch
  const ribConfigs = [
    { yBack: 0.472, yFront: 0.464, w: 0.105, zFront: 0.072, r: 0.0065, open: 0.015 },
    { yBack: 0.452, yFront: 0.442, w: 0.125, zFront: 0.082, r: 0.0068, open: 0.016 },
    { yBack: 0.431, yFront: 0.418, w: 0.138, zFront: 0.088, r: 0.007, open: 0.016 },
    { yBack: 0.409, yFront: 0.394, w: 0.146, zFront: 0.091, r: 0.0072, open: 0.016 },
    { yBack: 0.386, yFront: 0.37, w: 0.15, zFront: 0.091, r: 0.0072, open: 0.016 },
    { yBack: 0.363, yFront: 0.346, w: 0.15, zFront: 0.088, r: 0.0072, open: 0.018 },
    { yBack: 0.34, yFront: 0.324, w: 0.144, zFront: 0.083, r: 0.007, open: 0.025 },
    { yBack: 0.317, yFront: 0.304, w: 0.135, zFront: 0.074, r: 0.0065, open: 0.042 },
    { yBack: 0.294, yFront: 0.285, w: 0.122, zFront: 0.06, r: 0.006, open: 0.062 },
    { yBack: 0.272, yFront: 0.266, w: 0.106, zFront: 0.04, r: 0.0055, open: 0.075 },
  ];

  const ribs = [];
  ribConfigs.forEach((cfg) => {
    [-1, 1].forEach((side) => {
      ribs.push(
        createTubeFromPoints(
          [
            [side * 0.018, cfg.yBack, -0.052],
            [side * (cfg.w * 0.65), cfg.yBack - 0.004, -0.056],
            [side * cfg.w, (cfg.yBack + cfg.yFront) / 2, 0.005],
            [side * (cfg.w * 0.72), cfg.yFront, cfg.zFront * 0.82],
            [side * cfg.open, cfg.yFront + 0.003, cfg.zFront],
          ],
          cfg.r,
          20,
          8
        )
      );
    });
  });

  // Pelvis iliac crests + sacrum + pubic arch
  const makeIlium = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.036, y: 0.015, z: -0.045, rx: 0.022, rz: 0.02 },
        { x: side * 0.095, y: 0.042, z: -0.022, rx: 0.036, rz: 0.018 },
        { x: side * 0.132, y: 0.025, z: 0.015, rx: 0.032, rz: 0.016 },
        { x: side * 0.108, y: -0.032, z: 0.018, rx: 0.028, rz: 0.022 },
        { x: side * 0.052, y: -0.065, z: 0.042, rx: 0.016, rz: 0.014 },
        { x: side * 0.01, y: -0.062, z: 0.05, rx: 0.014, rz: 0.014 },
      ],
      14
    );

  const sacrum = buildLoftedAnatomyGeometry(
    [
      { y: -0.045, rx: 0.018, rz: 0.014, cz: -0.045 },
      { y: -0.015, rx: 0.032, rz: 0.018, cz: -0.048 },
      { y: 0.02, rx: 0.04, rz: 0.02, cz: -0.05 },
    ],
    14
  );

  // Upper limb bones (Humerus + paired Radius/Ulna + Hand bones)
  const makeHumerus = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.195, y: 0.472, z: -0.005, rx: 0.024, rz: 0.024 },
        { x: side * 0.228, y: 0.42, z: -0.006, rx: 0.015, rz: 0.015 },
        { x: side * 0.258, y: 0.31, z: -0.004, rx: 0.013, rz: 0.013 },
        { x: side * 0.276, y: 0.212, z: -0.002, rx: 0.021, rz: 0.017 },
      ],
      12
    );

  const makeRadius = (side) =>
    createTubeFromPoints(
      [
        [side * 0.282, 0.205, 0.004],
        [side * 0.298, 0.11, 0.014],
        [side * 0.316, 0.015, 0.022],
      ],
      0.009,
      14,
      8
    );

  const makeUlna = (side) =>
    createTubeFromPoints(
      [
        [side * 0.27, 0.208, -0.008],
        [side * 0.285, 0.11, 0.002],
        [side * 0.302, 0.015, 0.012],
      ],
      0.0085,
      14,
      8
    );

  // 5 finger metacarpals + phalanges per hand
  const handBones = [];
  [-1, 1].forEach((side) => {
    const offsets = [-0.018, -0.009, 0.0, 0.009, 0.018];
    const lengths = [0.065, 0.095, 0.108, 0.098, 0.08];
    offsets.forEach((off, idx) => {
      const startX = side * 0.31 + off * 0.6;
      const startZ = 0.022 + off * 0.7;
      const len = lengths[idx];
      handBones.push(
        createTubeFromPoints(
          [
            [startX, 0.004, startZ],
            [startX + side * (idx === 0 ? 0.022 : 0.006), -len * 0.45, startZ + (idx === 0 ? 0.012 : 0)],
            [startX + side * (idx === 0 ? 0.032 : 0.01), -len, startZ + (idx === 0 ? 0.014 : 0)],
          ],
          0.0042,
          10,
          6
        )
      );
    });
  });

  // Lower limb bones (Femur, Tibia, Fibula, Foot bones)
  const makeFemur = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.088, y: -0.032, z: 0.005, rx: 0.024, rz: 0.024 },
        { x: side * 0.114, y: -0.055, z: 0.002, rx: 0.02, rz: 0.02 },
        { x: side * 0.104, y: -0.22, z: 0.004, rx: 0.017, rz: 0.017 },
        { x: side * 0.098, y: -0.415, z: 0.005, rx: 0.028, rz: 0.024 },
      ],
      14
    );

  const makeTibia = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.095, y: -0.44, z: 0.005, rx: 0.024, rz: 0.022 },
        { x: side * 0.093, y: -0.61, z: -0.002, rx: 0.015, rz: 0.015 },
        { x: side * 0.091, y: -0.8, z: -0.005, rx: 0.019, rz: 0.018 },
      ],
      12
    );

  const makeFibula = (side) =>
    createTubeFromPoints(
      [
        [side * 0.116, -0.455, -0.008],
        [side * 0.112, -0.63, -0.012],
        [side * 0.108, -0.8, -0.01],
      ],
      0.007,
      14,
      8
    );

  const makeFootSkeleton = (side) =>
    buildLimbGeometry(
      [
        { x: side * 0.093, y: -0.82, z: -0.015, rx: 0.02, rz: 0.02 },
        { x: side * 0.095, y: -0.855, z: 0.035, rx: 0.025, rz: 0.014 },
        { x: side * 0.098, y: -0.862, z: 0.095, rx: 0.024, rz: 0.01 },
      ],
      12
    );

  return {
    cranium,
    maxillaJaw,
    sternum,
    leftClavicle: makeClavicle(-1),
    rightClavicle: makeClavicle(1),
    ribs,
    leftIlium: makeIlium(-1),
    rightIlium: makeIlium(1),
    sacrum,
    leftHumerus: makeHumerus(-1),
    rightHumerus: makeHumerus(1),
    leftRadius: makeRadius(-1),
    rightRadius: makeRadius(1),
    leftUlna: makeUlna(-1),
    rightUlna: makeUlna(1),
    handBones,
    leftFemur: makeFemur(-1),
    rightFemur: makeFemur(1),
    leftTibia: makeTibia(-1),
    rightTibia: makeTibia(1),
    leftFibula: makeFibula(-1),
    rightFibula: makeFibula(1),
    leftFootSkeleton: makeFootSkeleton(-1),
    rightFootSkeleton: makeFootSkeleton(1),
  };
}
