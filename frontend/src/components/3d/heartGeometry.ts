import * as THREE from 'three';

/**
 * Procedural, anatomically inspired heart (original geometry, no external model).
 * The surface is a deformed sphere: tapered toward a left-leaning apex, with atrial
 * and auricle volumes at the base, an interventricular groove and an AV (coronary) sulcus.
 * Everything else (vessels, coronary paths, scan rings, data points) is derived from the
 * same surface function, so every layer sits exactly on the anatomy.
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function bump(x: number, y: number, z: number, ax: number, ay: number, az: number, amp: number, w: number) {
  const d2 = (x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2;
  return amp * Math.exp(-d2 / w);
}

/** Groove azimuth for the anterior interventricular groove at height t (0 apex … 1 base). */
const grooveAz = (t: number) => 0.32 - 0.28 * (1 - t);

/** Maps a unit direction to a point on the heart surface (local space). */
export function heartSurface(dir: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
  const { x, y, z } = dir;
  const t = (y + 1) / 2; // 0 at apex, 1 at base
  const low = 1 - t;

  // Taper toward the apex; base is broad.
  const taper = (0.26 + 0.74 * Math.pow(smooth(0, 0.78, t), 0.58)) * (1 - 0.14 * smooth(0.62, 1, t));
  let px = x * 0.98 * taper;
  let py = y * 1.08;
  const pz = z * 0.8 * taper;
  if (py > 0.8) py = 0.8 + (py - 0.8) * 0.75; // slightly flatter base

  // Atria (posterior, at the base) and auricles (small anterior appendages).
  const b =
    bump(x, y, z, -0.6, 0.72, -0.2, 0.3, 0.09) + // right atrium
    bump(x, y, z, 0.45, 0.78, -0.42, 0.24, 0.08) + // left atrium
    bump(x, y, z, 0.66, 0.55, 0.42, 0.12, 0.028) + // left auricle
    bump(x, y, z, -0.74, 0.52, 0.4, 0.11, 0.03) + // right auricle
    bump(x, y, z, 0.15, -0.2, 0.75, 0.04, 0.12) + // right ventricle fullness
    bump(x, y, z, 0.65, -0.35, -0.1, 0.05, 0.15); // left ventricle wall

  // Anterior interventricular groove and the coronary (AV) sulcus.
  const az = Math.atan2(x, z);
  const g = Math.exp(-(((az - grooveAz(t)) / 0.1) ** 2)) * smooth(0.06, 0.3, t) * (1 - smooth(0.66, 0.8, t));
  const posteriorGroove =
    Math.exp(-(((Math.abs(az) - 2.75) / 0.12) ** 2)) * smooth(0.06, 0.3, t) * (1 - smooth(0.66, 0.8, t));
  const sulcus = Math.exp(-(((t - 0.73) / 0.03) ** 2));
  const k = 1 + b - 0.045 * g - 0.03 * posteriorGroove - 0.018 * sulcus;

  // Apex leans toward the patient's left (viewer's right) and slightly forward.
  px += 0.24 * low * low;
  const pzz = pz + 0.06 * low * low;

  return out.set(px * k, py + b * 0.3, pzz * k);
}

export function dirFromTAz(t: number, az: number, out = new THREE.Vector3()) {
  const y = t * 2 - 1;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  return out.set(r * Math.sin(az), y, r * Math.cos(az));
}

export function createHeartBody(segments: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const o = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    heartSurface(v, o);
    pos.setXYZ(i, o.x, o.y, o.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Great vessels: aorta with arch branches, pulmonary trunk, superior vena cava. */
export function createVessels(radial: number) {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const specs: { pts: THREE.Vector3[]; r: number }[] = [
    // Ascending aorta, arch and descending aorta
    { pts: [v(-0.06, 0.55, 0.05), v(-0.1, 1.15, 0.1), v(0.02, 1.48, 0.0), v(0.32, 1.42, -0.22), v(0.44, 1.0, -0.42), v(0.42, 0.35, -0.55)], r: 0.15 },
    // Arch branches
    { pts: [v(-0.06, 1.46, 0.05), v(-0.1, 1.68, 0.06), v(-0.12, 1.86, 0.05)], r: 0.048 },
    { pts: [v(0.08, 1.52, -0.05), v(0.08, 1.74, -0.06), v(0.07, 1.9, -0.06)], r: 0.042 },
    { pts: [v(0.22, 1.48, -0.14), v(0.26, 1.7, -0.16), v(0.27, 1.84, -0.17)], r: 0.04 },
    // Pulmonary trunk and its two branches
    { pts: [v(0.22, 0.5, 0.4), v(0.28, 0.98, 0.34), v(0.24, 1.2, 0.12)], r: 0.13 },
    { pts: [v(0.24, 1.18, 0.14), v(0.5, 1.22, 0.0), v(0.78, 1.12, -0.12)], r: 0.075 },
    { pts: [v(0.22, 1.18, 0.12), v(-0.1, 1.24, -0.04), v(-0.36, 1.16, -0.12)], r: 0.07 },
    // Superior vena cava
    { pts: [v(-0.52, 0.62, -0.05), v(-0.54, 1.05, -0.02), v(-0.52, 1.42, 0.0)], r: 0.1 },
  ];
  return specs.map(({ pts, r }) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 48, r, radial, false);
  });
}

/** Coronary paths traced on the surface itself, used for the vessels and the luminous pulses. */
export function createCoronaryCurves(): THREE.CatmullRomCurve3[] {
  const onSurface = (t: number, az: number, lift = 1.012) => heartSurface(dirFromTAz(t, az)).multiplyScalar(lift);
  const path = (n: number, f: (s: number) => [number, number]) =>
    new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => onSurface(...f(i / (n - 1)))));

  return [
    // Left anterior descending, along the groove to the apex
    path(20, (s) => {
      const t = 0.74 - s * 0.68;
      return [t, grooveAz(t)];
    }),
    // Circumflex, around the left side in the sulcus
    path(16, (s) => [0.73, 0.35 + s * 2.0]),
    // Right coronary artery, around the right side in the sulcus
    path(18, (s) => [0.73, 0.2 - s * 2.6]),
    // Diagonal branches
    path(10, (s) => [0.62 - s * 0.32, grooveAz(0.62) + 0.08 + s * 0.65]),
    path(10, (s) => [0.45 - s * 0.25, grooveAz(0.45) + 0.06 + s * 0.6]),
    // Marginal branch on the right
    path(10, (s) => [0.72 - s * 0.4, -1.25 - s * 0.15]),
    // Posterior descending
    path(12, (s) => [0.72 - s * 0.55, -2.75 + s * 0.1]),
  ];
}

export function createCoronaryTubes(curves: THREE.CatmullRomCurve3[], radius: number, radial: number) {
  return curves.map((c, i) => new THREE.TubeGeometry(c, 80, i < 3 ? radius : radius * 0.7, radial, false));
}

/** Horizontal scan contours plus a few meridians, merged into one LineSegments geometry. */
export function createScanRings(levels = 16, meridians = 10, samples = 120): THREE.BufferGeometry {
  const pts: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let l = 0; l < levels; l++) {
    const t = 0.06 + (l / (levels - 1)) * 0.86;
    for (let s = 0; s < samples; s++) {
      heartSurface(dirFromTAz(t, (s / samples) * Math.PI * 2), a).multiplyScalar(1.02);
      heartSurface(dirFromTAz(t, ((s + 1) / samples) * Math.PI * 2), b).multiplyScalar(1.02);
      pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  for (let m = 0; m < meridians; m++) {
    const az = (m / meridians) * Math.PI * 2;
    for (let s = 0; s < 40; s++) {
      heartSurface(dirFromTAz(0.02 + (s / 40) * 0.9, az), a).multiplyScalar(1.02);
      heartSurface(dirFromTAz(0.02 + ((s + 1) / 40) * 0.9, az), b).multiplyScalar(1.02);
      pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/** Evenly distributed sample points on the surface (Fibonacci sphere). */
export function createSurfacePoints(count: number): THREE.BufferGeometry {
  const pts = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const d = new THREE.Vector3();
  const o = new THREE.Vector3();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    d.set(Math.cos(th) * r, y, Math.sin(th) * r);
    heartSurface(d, o).multiplyScalar(1.05);
    pts.set([o.x, o.y, o.z], i * 3);
    seeds[i] = (i * 0.618) % 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return geo;
}

/**
 * Orbit positions for the 13 feature nodes: a tilted elliptical ring around the heart,
 * plus the surface anchor each node connects to.
 */
export function createNodeLayout(count = 13) {
  const nodes: THREE.Vector3[] = [];
  const anchors: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3;
    const yy = Math.sin(a * 2) * 0.35 + (i % 2 ? 0.25 : -0.15);
    const n = new THREE.Vector3(Math.cos(a) * 1.75, yy + 0.15, Math.sin(a) * 1.4);
    nodes.push(n);
    const dir = n.clone().setY(yy * 0.8).normalize();
    anchors.push(heartSurface(dir).multiplyScalar(1.01));
  }
  return { nodes, anchors };
}
