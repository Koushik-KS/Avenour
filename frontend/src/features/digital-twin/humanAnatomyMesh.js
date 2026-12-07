import * as THREE from "three";

/**
 * Build a smooth lofted anatomical mesh from a list of cross-section rings.
 */
export function buildLoftedAnatomyGeometry(rings, radialSegments = 32) {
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
 * Build a smooth lofted limb along a 3D centerline curve of control points.
 */
export function buildLimbGeometry(points, radialSegments = 22) {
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

      const vx = p.x + binormal.x * cosT * p.rx + normal.x * sinT * p.rz;
      const vy = p.y + binormal.y * cosT * p.rx + normal.y * sinT * p.rz;
      const vz = p.z + binormal.z * cosT * p.rx + normal.z * sinT * p.rz;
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

/**
 * Outer translucent cyan anatomical body shell (natural human proportions).
 */
export function createHumanAnatomyGeometries() {
  const head = buildLoftedAnatomyGeometry([
    { y: 0.635, rx: 0.04, rz: 0.046, cz: 0.015 },
    { y: 0.665, rx: 0.058, rz: 0.072, cz: 0.014, frontPull: 0.014 },
    { y: 0.71, rx: 0.072, rz: 0.088, cz: 0.008, frontPull: 0.016 },
    { y: 0.76, rx: 0.079, rz: 0.095, cz: 0.002, frontPull: 0.008 },
    { y: 0.81, rx: 0.075, rz: 0.091, cz: -0.004 },
    { y: 0.855, rx: 0.056, rz: 0.068, cz: -0.005 },
    { y: 0.882, rx: 0.024, rz: 0.03, cz: -0.005 },
  ]);

  const neckShoulders = buildLoftedAnatomyGeometry([
    { y: 0.49, rx: 0.215, rz: 0.11, cz: -0.004, frontPull: 0.014 },
    { y: 0.535, rx: 0.142, rz: 0.082, cz: -0.008 },
    { y: 0.568, rx: 0.068, rz: 0.062, cz: -0.004 },
    { y: 0.615, rx: 0.057, rz: 0.057, cz: 0.002 },
    { y: 0.65, rx: 0.055, rz: 0.056, cz: 0.006 },
  ]);

  const chestThorax = buildLoftedAnatomyGeometry([
    { y: 0.27, rx: 0.158, rz: 0.105, cz: 0.0, frontPull: 0.012, backFlat: 0.12 },
    { y: 0.34, rx: 0.178, rz: 0.118, cz: 0.004, frontPull: 0.02, backFlat: 0.15 },
    { y: 0.42, rx: 0.202, rz: 0.124, cz: 0.005, frontPull: 0.022, backFlat: 0.16 },
    { y: 0.49, rx: 0.215, rz: 0.11, cz: -0.004, frontPull: 0.014, backFlat: 0.12 },
  ]);

  const abdomenCore = buildLoftedAnatomyGeometry([
    { y: 0.01, rx: 0.175, rz: 0.112, cz: 0.0, frontPull: 0.01, backFlat: 0.1 },
    { y: 0.085, rx: 0.16, rz: 0.104, cz: 0.004, frontPull: 0.012 },
    { y: 0.165, rx: 0.148, rz: 0.098, cz: 0.006, frontPull: 0.012 },
    { y: 0.27, rx: 0.158, rz: 0.105, cz: 0.0, frontPull: 0.012 },
  ]);

  const pelvis = buildLoftedAnatomyGeometry([
    { y: -0.075, rx: 0.165, rz: 0.108, cz: -0.005 },
    { y: -0.025, rx: 0.178, rz: 0.115, cz: -0.003 },
    { y: 0.015, rx: 0.175, rz: 0.112, cz: 0.0 },
  ]);

  const makeArm = (side) =>
    buildLimbGeometry([
      { x: side * 0.205, y: 0.47, z: -0.004, rx: 0.062, rz: 0.062 },
      { x: side * 0.242, y: 0.41, z: -0.006, rx: 0.056, rz: 0.058 },
      { x: side * 0.262, y: 0.31, z: -0.004, rx: 0.049, rz: 0.051 },
      { x: side * 0.278, y: 0.205, z: -0.002, rx: 0.043, rz: 0.044 },
      { x: side * 0.296, y: 0.11, z: 0.01, rx: 0.042, rz: 0.04 },
      { x: side * 0.312, y: 0.01, z: 0.02, rx: 0.031, rz: 0.028 },
    ]);

  const makeHand = (side) =>
    buildLimbGeometry([
      { x: side * 0.312, y: 0.01, z: 0.02, rx: 0.03, rz: 0.024 },
      { x: side * 0.322, y: -0.042, z: 0.024, rx: 0.037, rz: 0.019 },
      { x: side * 0.328, y: -0.095, z: 0.026, rx: 0.034, rz: 0.015 },
      { x: side * 0.332, y: -0.152, z: 0.025, rx: 0.022, rz: 0.011 },
    ]);

  const makeLeg = (side) =>
    buildLimbGeometry([
      { x: side * 0.098, y: -0.035, z: -0.002, rx: 0.09, rz: 0.094 },
      { x: side * 0.104, y: -0.16, z: 0.004, rx: 0.082, rz: 0.086 },
      { x: side * 0.102, y: -0.31, z: 0.004, rx: 0.067, rz: 0.069 },
      { x: side * 0.1, y: -0.43, z: 0.006, rx: 0.056, rz: 0.058 },
      { x: side * 0.098, y: -0.54, z: -0.006, rx: 0.059, rz: 0.062 },
      { x: side * 0.096, y: -0.68, z: -0.01, rx: 0.045, rz: 0.046 },
      { x: side * 0.095, y: -0.8, z: -0.008, rx: 0.036, rz: 0.038 },
    ]);

  const makeFoot = (side) =>
    buildLimbGeometry([
      { x: side * 0.095, y: -0.805, z: -0.016, rx: 0.037, rz: 0.037 },
      { x: side * 0.096, y: -0.848, z: 0.012, rx: 0.041, rz: 0.03 },
      { x: side * 0.098, y: -0.862, z: 0.068, rx: 0.045, rz: 0.023 },
      { x: side * 0.099, y: -0.866, z: 0.12, rx: 0.035, rz: 0.015 },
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
