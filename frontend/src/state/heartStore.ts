/**
 * A tiny mutable store shared between the DOM pages and the single persistent 3D scene.
 * Pages write targets (cheap, no React re-render); the scene eases toward them every frame.
 * Keeping one Canvas for the whole site preserves visual continuity between pages
 * without duplicating the heart's geometry or GPU resources.
 */
export interface HeartTarget {
  /** Horizontal placement as a fraction of half the viewport width (-1 left … 1 right). */
  x: number;
  /** Vertical placement as a fraction of half the viewport height. */
  y: number;
  scale: number;
  /** Overall visibility 0–1. At 0 the scene stops rendering. */
  opacity: number;
  /** Opacity of the solid anatomical surface. */
  solid: number;
  /** Scan-contour rings around the surface. */
  rings: number;
  /** Sampled surface point cloud (data view). */
  points: number;
  /** Fraction of the 13 feature nodes revealed. */
  nodes: number;
  /** Thin lines connecting nodes to the heart surface. */
  links: number;
  /** Feature labels on nodes (desktop only). */
  labels: number;
  /** 0 = nodes on their orbit, 1 = drawn into the heart (processing). */
  converge: number;
  /** Strength of the luminous pulse traveling along the vessels. */
  pulse: number;
  /** Heartbeat amplitude multiplier (kept subtle). */
  beat: number;
  /** Extra rotation around Y driven by scroll, in radians. */
  scrollRotation: number;
  /** Camera distance. */
  cameraZ: number;
  /** Idle auto-rotation speed (radians per second). */
  spin: number;
}

export const HEART_PRESETS = {
  hero: {
    x: 0.42, y: 0, scale: 1, opacity: 1, solid: 1, rings: 0, points: 0, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0.55, beat: 1, scrollRotation: 0, cameraZ: 7.8, spin: 0.08,
  },
  data: {
    x: 0.22, y: 0, scale: 0.95, opacity: 1, solid: 0.85, rings: 0.55, points: 0, nodes: 1, links: 1, labels: 1,
    converge: 0, pulse: 0.7, beat: 1, scrollRotation: 0, cameraZ: 7.0, spin: 0.05,
  },
  pipeline: {
    x: 0, y: 0, scale: 0.95, opacity: 0.3, solid: 0.5, rings: 0.8, points: 0.6, nodes: 0, links: 0, labels: 0,
    converge: 0.3, pulse: 0.9, beat: 1, scrollRotation: 0, cameraZ: 8.2, spin: 0.06,
  },
  cta: {
    x: 0, y: 0.05, scale: 0.9, opacity: 0.32, solid: 1, rings: 0.2, points: 0, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0.6, beat: 1, scrollRotation: 0, cameraZ: 8.0, spin: 0.06,
  },
  assessment: {
    x: 0.5, y: 0, scale: 0.85, opacity: 0.9, solid: 0.55, rings: 0.75, points: 0.25, nodes: 1, links: 0.8, labels: 0,
    converge: 0, pulse: 0.5, beat: 0.8, scrollRotation: 0, cameraZ: 8.0, spin: 0.05,
  },
  processing: {
    x: 0, y: 0.34, scale: 0.72, opacity: 1, solid: 0.7, rings: 1, points: 0.5, nodes: 1, links: 1, labels: 0,
    converge: 1, pulse: 1, beat: 1.1, scrollRotation: 0, cameraZ: 7.2, spin: 0.25,
  },
  results: {
    x: 0.6, y: 0, scale: 0.9, opacity: 1, solid: 0.8, rings: 0.35, points: 0, nodes: 1, links: 1, labels: 0,
    converge: 0, pulse: 0.6, beat: 0.9, scrollRotation: 0, cameraZ: 7.6, spin: 0.05,
  },
  insights: {
    x: 0.45, y: 0, scale: 0.9, opacity: 0.95, solid: 0.25, rings: 0.9, points: 1, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0.8, beat: 0.6, scrollRotation: 0, cameraZ: 7.6, spin: 0.07,
  },
  about: {
    x: 0.45, y: 0, scale: 1, opacity: 1, solid: 1, rings: 0.15, points: 0, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0.45, beat: 0.8, scrollRotation: 0, cameraZ: 7.8, spin: 0.05,
  },
  closing: {
    x: 0, y: 0.12, scale: 0.8, opacity: 0.3, solid: 1, rings: 0.1, points: 0, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0.4, beat: 0.7, scrollRotation: 0, cameraZ: 8.2, spin: 0.04,
  },
  hidden: {
    x: 0, y: 0, scale: 0.9, opacity: 0, solid: 1, rings: 0, points: 0, nodes: 0, links: 0, labels: 0,
    converge: 0, pulse: 0, beat: 0, scrollRotation: 0, cameraZ: 8.0, spin: 0,
  },
} satisfies Record<string, HeartTarget>;

export type HeartPresetName = keyof typeof HEART_PRESETS;

type Listener = () => void;

class HeartStore {
  target: HeartTarget = { ...HEART_PRESETS.hidden };
  /** Per-feature node brightness (0–1), in FEATURE_NAMES order. */
  nodeActive = new Float32Array(13).fill(1);
  /** Per-feature direction for results: 1 toward class 1, -1 toward class 0, 0 neutral. */
  nodeSign = new Float32Array(13);
  /** Per-feature emphasis 0–1 (e.g. relative SHAP magnitude). */
  nodeWeight = new Float32Array(13).fill(0);
  private listeners = new Set<Listener>();

  set(partial: Partial<HeartTarget>) {
    Object.assign(this.target, partial);
    this.emit();
  }

  preset(name: HeartPresetName, extra?: Partial<HeartTarget>) {
    this.target = { ...HEART_PRESETS[name], ...extra };
    this.emit();
  }

  setNodes(active?: ArrayLike<number>, sign?: ArrayLike<number>, weight?: ArrayLike<number>) {
    if (active) this.nodeActive.set(active);
    if (sign) this.nodeSign.set(sign);
    if (weight) this.nodeWeight.set(weight);
    this.emit();
  }

  resetNodes() {
    this.nodeActive.fill(1);
    this.nodeSign.fill(0);
    this.nodeWeight.fill(0);
    this.emit();
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

export const heartStore = new HeartStore();

export function mix(a: HeartTarget, b: HeartTarget, t: number): HeartTarget {
  const out = { ...a };
  (Object.keys(a) as (keyof HeartTarget)[]).forEach((k) => {
    out[k] = a[k] + (b[k] - a[k]) * t;
  });
  return out;
}
