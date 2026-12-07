import * as THREE from "three";

/**
 * Build a smooth lofted anatomical mesh from a list of cross-section rings.
 * Each ring: { y, rx, rz, cx = 0, cz = 0, pinchBack = 0, pinchFront = 0 }
 */
export function buildLoftedAnatomyGeometry(rings, radialSegments = 28) {
  const positions = [];
  const indices = [];

  const ringCount = rings.length;
  const stride = radialSegments + 1;

  for (let r = 0; r < ringCount; r += 1) {
    const { y, rx, rz, cx = 0, cz = 0, frontPull = 0, backFlat = 0 } = rings[r];
    for (let s = 0; s <= radialSegments; s += 1) {
      const theta = (s / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let zLocal = sinT * rz;
      if (sinT > 0 && frontPull !== 0) {
        zLocal += frontPull * Math.pow(sinT, 2);
      }
      if (sinT < 0 && backFlat !== 0) {
        zLocal *= 1 - backFlat * Math.abs(sinT);
      }

      const x = cx + cosT * rx;
      const z = cz + zLocal;
      positions.push(x, y, z);
    }
  }

  for (let r = 0; r < ringCount - 1; r += 1) {
    for (let s = 0; s < radialSegments; s += 1) {
      const a = r * stride + s;
      const b = a + stride;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  // Cap bottom and top
  const bottomCenterIdx = positions.length / 3;
  const first = rings[0];
  positions.push(first.cx || 0, first.y, first.cz || 0);
  for (let s = 0; s < radialSegments; s += 1) {
    indices.push(bottomCenterIdx, s + 1, s);
  }

  const topCenterIdx = positions.length / 3;
  const last = rings[ringCount - 1];
  const lastBase = (ringCount - 1) * stride;
  positions.push(last.cx || 0, last.y, last.cz || 0);
  for (let s = 0; s < radialSegments; s += 1) {
    indices.push(topCenterIdx, lastBase + s, lastBase + s + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Build a smooth lofted limb along a 3D centerline curve of control points:
 * points: [{ x, y, z, rx, rz }]
 */
export function buildLimbGeometry(points, radialSegments = 20) {
  const positions = [];
  const indices = [];
  const stride = radialSegments + 1;

  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];

    const tangent = new THREE.Vector3(
      next.x - prev.x,
      next.y - prev.y,
      next.z - prev.z
    ).normalize();

    const ref = new THREE.Vector3(0, 0, 1);
    const binormal = new THREE.Vector3().crossVectors(tangent, ref);
    if (binormal.lengthSq() < 0.0001) {
      binormal.set(1, 0, 0);
    } else {
      binormal.normalize();
    }
    const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    for (let s = 0; s <= radialSegments; s += 1) {
      const theta = (s / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const vx =
        p.x + binormal.x * cosT * p.rx + normal.x * sinT * p.rz;
      const vy =
        p.y + binormal.y * cosT * p.rx + normal.y * sinT * p.rz;
      const vz =
        p.z + binormal.z * cosT * p.rx + normal.z * sinT * p.rz;
      positions.push(vx, vy, vz);
    }
  }

  for (let i = 0; i < points.length - 1; i += 1) {
    for (let s = 0; s < radialSegments; s += 1) {
      const a = i * stride + s;
      const b = a + stride;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const startCenter = positions.length / 3;
  positions.push(points[0].x, points[0].y, points[0].z);
  for (let s = 0; s < radialSegments; s += 1) {
    indices.push(startCenter, s + 1, s);
  }

  const endCenter = positions.length / 3;
  const last = points[points.length - 1];
  const lastBase = (points.length - 1) * stride;
  positions.push(last.x, last.y, last.z);
  for (let s = 0; s < radialSegments; s += 1) {
    indices.push(endCenter, lastBase + s, lastBase + s + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function createHumanAnatomyGeometries() {
  // Normalized full human height ~ 1.76 units (y: -0.88 feet to +0.88 crown)
  const head = buildLoftedAnatomyGeometry([
    { y: 0.635, rx: 0.036, rz: 0.042, cz: 0.018 }, // chin
    { y: 0.665, rx: 0.056, rz: 0.068, cz: 0.015, frontPull: 0.012 }, // jaw
    { y: 0.705, rx: 0.068, rz: 0.082, cz: 0.008, frontPull: 0.014 }, // cheekbones / nose level
    { y: 0.755, rx: 0.074, rz: 0.09, cz: 0.002, frontPull: 0.006 }, // brow / cranium
    { y: 0.805, rx: 0.071, rz: 0.086, cz: -0.004 }, // upper cranium
    { y: 0.85, rx: 0.052, rz: 0.064, cz: -0.005 }, // crown taper
    { y: 0.875, rx: 0.022, rz: 0.028, cz: -0.005 }, // vertex
  ]);

  const neckShoulders = buildLoftedAnatomyGeometry([
    { y: 0.495, rx: 0.195, rz: 0.1, cz: -0.005, frontPull: 0.012 }, // shoulder/clavicle line
    { y: 0.535, rx: 0.135, rz: 0.075, cz: -0.008 }, // upper trapezius
    { y: 0.568, rx: 0.062, rz: 0.056, cz: -0.004 }, // neck base
    { y: 0.615, rx: 0.052, rz: 0.052, cz: 0.002 }, // mid neck
    { y: 0.648, rx: 0.05, rz: 0.052, cz: 0.006 }, // sub-jaw
  ]);

  const chestThorax = buildLoftedAnatomyGeometry([
    { y: 0.27, rx: 0.145, rz: 0.095, cz: 0.0, frontPull: 0.01, backFlat: 0.12 }, // lower ribcage
    { y: 0.34, rx: 0.162, rz: 0.108, cz: 0.004, frontPull: 0.018, backFlat: 0.15 }, // mid chest
    { y: 0.42, rx: 0.184, rz: 0.114, cz: 0.005, frontPull: 0.02, backFlat: 0.16 }, // pectorals / upper ribcage
    { y: 0.495, rx: 0.195, rz: 0.1, cz: -0.005, frontPull: 0.012, backFlat: 0.12 }, // clavicle junction
  ]);

  const abdomenCore = buildLoftedAnatomyGeometry([
    { y: 0.01, rx: 0.165, rz: 0.104, cz: 0.0, frontPull: 0.008, backFlat: 0.1 }, // pelvis / hip crest
    { y: 0.085, rx: 0.15, rz: 0.096, cz: 0.004, frontPull: 0.012 }, // iliac waist
    { y: 0.165, rx: 0.138, rz: 0.092, cz: 0.006, frontPull: 0.012 }, // navel / waist
    { y: 0.27, rx: 0.145, rz: 0.095, cz: 0.0, frontPull: 0.01 }, // solar plexus
  ]);

  const pelvis = buildLoftedAnatomyGeometry([
    { y: -0.07, rx: 0.155, rz: 0.1, cz: -0.005 },
    { y: -0.025, rx: 0.168, rz: 0.108, cz: -0.003 },
    { y: 0.015, rx: 0.165, rz: 0.104, cz: 0.0 },
  ]);

  const makeArm = (side) =>
    buildLimbGeometry([
      { x: side * 0.195, y: 0.47, z: -0.005, rx: 0.056, rz: 0.056 }, // deltoid cap
      { x: side * 0.228, y: 0.41, z: -0.006, rx: 0.05, rz: 0.052 }, // upper deltoid
      { x: side * 0.244, y: 0.31, z: -0.004, rx: 0.044, rz: 0.046 }, // bicep/tricep
      { x: side * 0.258, y: 0.205, z: -0.002, rx: 0.039, rz: 0.04 }, // elbow
      { x: side * 0.274, y: 0.11, z: 0.01, rx: 0.038, rz: 0.036 }, // upper forearm
      { x: side * 0.288, y: 0.01, z: 0.022, rx: 0.028, rz: 0.025 }, // wrist
    ]);

  const makeHand = (side) =>
    buildLimbGeometry([
      { x: side * 0.288, y: 0.01, z: 0.022, rx: 0.027, rz: 0.022 }, // wrist
      { x: side * 0.296, y: -0.04, z: 0.026, rx: 0.034, rz: 0.017 }, // palm
      { x: side * 0.301, y: -0.09, z: 0.028, rx: 0.03, rz: 0.013 }, // knuckles
      { x: side * 0.303, y: -0.145, z: 0.027, rx: 0.019, rz: 0.009 }, // fingers
    ]);

  const makeLeg = (side) =>
    buildLimbGeometry([
      { x: side * 0.095, y: -0.035, z: -0.002, rx: 0.084, rz: 0.088 }, // hip socket
      { x: side * 0.1, y: -0.16, z: 0.004, rx: 0.076, rz: 0.08 }, // upper thigh / quad
      { x: side * 0.098, y: -0.31, z: 0.004, rx: 0.062, rz: 0.064 }, // lower thigh
      { x: side * 0.096, y: -0.43, z: 0.006, rx: 0.052, rz: 0.054 }, // knee
      { x: side * 0.095, y: -0.54, z: -0.006, rx: 0.055, rz: 0.058 }, // gastrocnemius calf
      { x: side * 0.093, y: -0.68, z: -0.01, rx: 0.041, rz: 0.042 }, // lower shin
      { x: side * 0.092, y: -0.8, z: -0.008, rx: 0.033, rz: 0.035 }, // ankle
    ]);

  const makeFoot = (side) =>
    buildLimbGeometry([
      { x: side * 0.092, y: -0.805, z: -0.016, rx: 0.034, rz: 0.034 }, // ankle/heel
      { x: side * 0.093, y: -0.848, z: 0.012, rx: 0.038, rz: 0.028 }, // arch
      { x: side * 0.095, y: -0.862, z: 0.068, rx: 0.042, rz: 0.021 }, // forefoot
      { x: side * 0.096, y: -0.866, z: 0.118, rx: 0.032, rz: 0.014 }, // toes
    ]);

  return {
    head,
    neckShoulders,
    chestThorax,
    abdomenCore,
    pelvis,
    leftArm: makeArm(-1),
    rightArm: makeArm(1),
    leftHand: makeHand(-1),
    rightHand: makeHand(1),
    leftLeg: makeLeg(-1),
    rightLeg: makeLeg(1),
    leftFoot: makeFoot(-1),
    rightFoot: makeFoot(1),
  };
}
