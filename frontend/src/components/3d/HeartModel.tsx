import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createCoronaryCurves,
  createCoronaryTubes,
  createHeartBody,
  createNodeLayout,
  createScanRings,
  createSurfacePoints,
  createVessels,
} from './heartGeometry';
import { heartStore, type HeartTarget } from '../../state/heartStore';
import { nodeLabelEls } from './labelRegistry';

const COLORS = {
  body: new THREE.Color('#21507a'),
  vessel: new THREE.Color('#255c86'),
  coronary: new THREE.Color('#4f9fb8'),
  teal: new THREE.Color('#69D5CC'),
  clinical: new THREE.Color('#4a9ac0'),
  white: new THREE.Color('#F3F6FA'),
  rim: new THREE.Color('#69D5CC'),
};

interface Props {
  quality: 'high' | 'low';
  reducedMotion: boolean;
  showLabels: boolean;
}

/** Lub-dub envelope over one beat (phase 0–1). Kept deliberately small and calm. */
function beatEnvelope(phase: number) {
  const lub = Math.exp(-(((phase - 0.08) / 0.045) ** 2));
  const dub = 0.55 * Math.exp(-(((phase - 0.27) / 0.05) ** 2));
  return lub + dub;
}

const BEAT_PERIOD = 1.05; // ~57 bpm: calm, natural

export function HeartModel({ quality, reducedMotion, showLabels }: Props) {
  const { camera, size, invalidate } = useThree();
  const root = useRef<THREE.Group>(null);
  const spinGroup = useRef<THREE.Group>(null);
  const beatGroup = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const current = useRef<HeartTarget>({ ...heartStore.target });
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const spinAngle = useRef(0);

  const high = quality === 'high';

  // ---------- Geometry (built once, disposed on unmount) ----------
  const geo = useMemo(() => {
    const body = createHeartBody(high ? 176 : 96);
    const vessels = mergeGeometries(createVessels(high ? 24 : 14));
    const curves = createCoronaryCurves();
    const coronary = mergeGeometries(createCoronaryTubes(curves, 0.016, 8));
    const pulseParts = createCoronaryTubes(curves, 0.024, 8).map((g, i) => {
      const n = g.attributes.position.count;
      g.setAttribute('aOffset', new THREE.Float32BufferAttribute(new Float32Array(n).fill(i * 0.37), 1));
      return g;
    });
    const pulse = mergeGeometries(pulseParts);
    const rings = createScanRings(high ? 18 : 12, high ? 12 : 8, high ? 120 : 72);
    const points = createSurfacePoints(high ? 1400 : 600);
    const layout = createNodeLayout(13);
    const links = new THREE.BufferGeometry();
    links.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 6), 3));
    links.setAttribute('color', new THREE.BufferAttribute(new Float32Array(13 * 6), 3));
    const node = new THREE.SphereGeometry(0.045, 16, 12);
    return { body, vessels, coronary, pulse, rings, points, layout, links, node };
  }, [high]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => {
        if (g instanceof THREE.BufferGeometry) g.dispose();
      });
    },
    [geo],
  );

  // ---------- Materials ----------
  const mats = useMemo(() => {
    const uniforms = {
      uBand: { value: 2 },
      uPulse: { value: 0.5 },
      uRim: { value: 0.55 },
      uRimColor: { value: COLORS.rim.clone() },
      uPulseColor: { value: COLORS.teal.clone() },
    };
    const body = new THREE.MeshPhysicalMaterial({
      color: COLORS.body,
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.75,
      clearcoatRoughness: 0.28,
      sheen: 0.35,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#3fa7b5'),
      transparent: true,
    });
    // Custom shading only where it adds meaning: a soft fresnel rim and a conduction-like
    // luminous band that travels from base to apex on each beat.
    body.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vObjY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjY = position.y;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vObjY;\nuniform float uBand;\nuniform float uPulse;\nuniform float uRim;\nuniform vec3 uRimColor;\nuniform vec3 uPulseColor;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float vqFres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
          totalEmissiveRadiance += uRimColor * vqFres * uRim;
          float vqBand = exp(-pow((vObjY - uBand) / 0.16, 2.0));
          totalEmissiveRadiance += uPulseColor * vqBand * uPulse * 0.35;`,
        );
    };

    const vessel = new THREE.MeshPhysicalMaterial({
      color: COLORS.vessel,
      roughness: 0.32,
      clearcoat: 0.6,
      clearcoatRoughness: 0.3,
      sheen: 0.5,
      sheenColor: new THREE.Color('#3fa7b5'),
      transparent: true,
    });
    const coronary = new THREE.MeshStandardMaterial({
      color: COLORS.coronary,
      roughness: 0.4,
      emissive: COLORS.teal,
      emissiveIntensity: 0.08,
      transparent: true,
    });
    const pulse = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0.6 }, uColor: { value: COLORS.teal.clone() } },
      vertexShader: /* glsl */ `
        attribute float aOffset; varying vec2 vUv; varying float vOff;
        void main(){ vUv = uv; vOff = aOffset; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uIntensity; uniform vec3 uColor; varying vec2 vUv; varying float vOff;
        void main(){
          float x = fract(vUv.x * 1.2 - uTime * 0.32 + vOff);
          float band = smoothstep(0.0, 0.05, x) * (1.0 - smoothstep(0.05, 0.2, x));
          float a = band * uIntensity;
          gl_FragColor = vec4(uColor * a, a);
        }`,
    });
    const rings = new THREE.LineBasicMaterial({ color: COLORS.teal, transparent: true, opacity: 0, depthWrite: false });
    const points = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uSize: { value: high ? 3.2 : 2.6 },
        uColor: { value: COLORS.teal.clone() },
        uPixelRatio: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime; uniform float uSize; uniform float uPixelRatio; varying float vTw;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          vTw = 0.55 + 0.45 * sin(uTime * 0.8 + aSeed * 6.2831);
          gl_PointSize = uSize * uPixelRatio * (6.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; uniform vec3 uColor; varying float vTw;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.15, d) * uOpacity * vTw;
          gl_FragColor = vec4(uColor * a, a);
        }`,
    });
    const links = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
    const nodes = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
    return { body, vessel, coronary, pulse, rings, points, links, nodes, uniforms };
  }, [high]);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => {
        if (m instanceof THREE.Material) m.dispose();
      });
    },
    [mats],
  );

  // ---------- Pointer-responsive rotation (window-level so the canvas never blocks clicks) ----------
  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  // In reduced-motion mode the scene renders on demand: redraw whenever a page changes the target.
  useEffect(() => {
    if (!reducedMotion) return;
    const unsub = heartStore.subscribe(() => invalidate());
    return () => {
      unsub();
    };
  }, [reducedMotion, invalidate]);

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpMatrix = useMemo(() => new THREE.Matrix4(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);
  const nodeLevels = useRef(new Float32Array(13));

  const isNarrow = size.width < 768;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const tgt = heartStore.target;
    const cur = current.current;

    // Ease every property toward its target (instant under reduced motion).
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    (Object.keys(tgt) as (keyof HeartTarget)[]).forEach((key) => {
      cur[key] += (tgt[key] - cur[key]) * k;
    });

    // Responsive placement: centred and quieter behind content on narrow screens.
    const narrow = isNarrow || size.width / size.height < 0.9;
    const px = narrow ? cur.x * 0.12 : cur.x;
    const py = narrow ? cur.y + 0.28 : cur.y;
    const sc = narrow ? cur.scale * 0.78 : cur.scale;
    const op = narrow ? cur.opacity * 0.45 : cur.opacity;

    const cam = camera as THREE.PerspectiveCamera;
    cam.position.z = cur.cameraZ;
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    const halfW = halfH * cam.aspect;

    if (root.current) {
      root.current.position.set(px * halfW * 0.92, py * halfH, 0);
      root.current.scale.setScalar(sc);
      root.current.visible = op > 0.005;
    }

    // Pointer tilt + scroll-driven + idle rotation.
    const p = pointer.current;
    const pk = 1 - Math.exp(-dt * 2.5);
    p.sx += (p.x - p.sx) * pk;
    p.sy += (p.y - p.sy) * pk;
    if (!reducedMotion) spinAngle.current += dt * cur.spin;
    if (spinGroup.current) {
      spinGroup.current.rotation.y = -0.35 + spinAngle.current + cur.scrollRotation + p.sx * 0.35;
      spinGroup.current.rotation.x = 0.08 + p.sy * 0.14;
    }

    // Subtle heartbeat.
    const phase = (t % BEAT_PERIOD) / BEAT_PERIOD;
    const env = reducedMotion ? 0 : beatEnvelope(phase);
    if (beatGroup.current) beatGroup.current.scale.setScalar(1 + 0.014 * cur.beat * env);

    // Materials.
    const solid = cur.solid * op;
    mats.body.opacity = solid;
    mats.body.depthWrite = solid > 0.98;
    mats.vessel.opacity = solid;
    mats.vessel.depthWrite = solid > 0.98;
    mats.coronary.opacity = Math.min(1, solid * 1.1);
    mats.uniforms.uBand.value = reducedMotion ? 3 : 1.0 - Math.min(1, phase * 3.2) * 2.3;
    mats.uniforms.uPulse.value = cur.pulse * op * (reducedMotion ? 0 : 1);
    mats.uniforms.uRim.value = 0.45 + 0.25 * cur.pulse;
    mats.pulse.uniforms.uTime.value = reducedMotion ? 0.4 : t;
    mats.pulse.uniforms.uIntensity.value = reducedMotion ? 0 : cur.pulse * op * 0.9;
    mats.rings.opacity = cur.rings * op * 0.22;
    mats.points.uniforms.uTime.value = t;
    mats.points.uniforms.uOpacity.value = cur.points * op * 0.75;
    mats.points.uniforms.uPixelRatio.value = state.viewport.dpr;

    // Feature nodes: reveal, activation, direction colour, convergence into the heart.
    const nodes = nodesRef.current;
    const linkPos = geo.links.attributes.position as THREE.BufferAttribute;
    const linkCol = geo.links.attributes.color as THREE.BufferAttribute;
    const { nodes: orbit, anchors } = geo.layout;
    const conv = cur.converge;
    const anyWeight = heartStore.nodeWeight.some((w) => w > 0);
    for (let i = 0; i < 13; i++) {
      const reveal = THREE.MathUtils.clamp(cur.nodes * 13 - i, 0, 1);
      const lvlTarget = reveal * (0.25 + 0.75 * heartStore.nodeActive[i]);
      nodeLevels.current[i] += (lvlTarget - nodeLevels.current[i]) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 5));
      const lvl = nodeLevels.current[i];

      const sign = heartStore.nodeSign[i];
      const w = heartStore.nodeWeight[i];
      if (sign > 0) tmpColor.copy(COLORS.clinical).lerp(COLORS.white, 0.15);
      else if (sign < 0) tmpColor.copy(COLORS.teal);
      else tmpColor.copy(COLORS.teal).lerp(COLORS.white, 0.35).multiplyScalar(anyWeight ? 0.45 : 1);

      // Gentle float + convergence toward the surface anchor.
      const bob = reducedMotion ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.04;
      tmpVec.copy(orbit[i]).lerp(anchors[i], conv * (0.85 + 0.15 * Math.sin(t * 2 + i)));
      tmpVec.y += bob;
      const s = Math.max(0.0001, lvl * (1 + (anyWeight ? w * 1.4 : 0)) * (1 + 0.25 * env * cur.pulse));
      tmpScale.setScalar(s);
      tmpMatrix.compose(tmpVec, tmpQuat, tmpScale);
      nodes?.setMatrixAt(i, tmpMatrix);
      nodes?.setColorAt(i, tmpColor.clone().multiplyScalar(0.5 + 0.5 * lvl));

      const a = anchors[i];
      linkPos.setXYZ(i * 2, a.x, a.y, a.z);
      linkPos.setXYZ(i * 2 + 1, tmpVec.x, tmpVec.y, tmpVec.z);
      const lc = tmpColor.clone().multiplyScalar(lvl * cur.links);
      linkCol.setXYZ(i * 2, lc.r * 0.2, lc.g * 0.2, lc.b * 0.2);
      linkCol.setXYZ(i * 2 + 1, lc.r, lc.g, lc.b);

      const label = showLabels ? nodeLabelEls[i] : null;
      if (label && spinGroup.current && root.current) {
        // Project to screen; fade labels on the far side of the heart.
        tmpVec.y += 0.17;
        tmpVec.applyMatrix4(spinGroup.current.matrixWorld);
        const facing = THREE.MathUtils.clamp((tmpVec.z - root.current.position.z + 0.6) / 1.6, 0, 1);
        const alpha = cur.labels * lvl * op * facing * (1 - conv);
        label.style.opacity = alpha.toFixed(3);
        if (alpha > 0.002) {
          tmpVec.project(camera);
          const sx = (tmpVec.x * 0.5 + 0.5) * size.width;
          const sy = (-tmpVec.y * 0.5 + 0.5) * size.height;
          label.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        }
      }
    }
    if (nodes) {
      nodes.instanceMatrix.needsUpdate = true;
      if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;
    }
    mats.nodes.opacity = Math.min(1, cur.nodes * 2) * op;
    mats.links.opacity = cur.links * op * 0.6;
    linkPos.needsUpdate = true;
    linkCol.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <group ref={spinGroup} position={[0, -0.28, 0]}>
        <group rotation={[0, 0, 0.32]}>
          <group ref={beatGroup}>
            <mesh geometry={geo.body} material={mats.body} renderOrder={2} />
            <mesh geometry={geo.vessels} material={mats.vessel} renderOrder={2} />
            <mesh geometry={geo.coronary} material={mats.coronary} renderOrder={3} />
            <mesh geometry={geo.pulse} material={mats.pulse} renderOrder={4} />
            <lineSegments geometry={geo.rings} material={mats.rings} renderOrder={5} />
            <points geometry={geo.points} material={mats.points} renderOrder={6} />
          </group>
        </group>
        <lineSegments geometry={geo.links} material={mats.links} renderOrder={7} />
        <instancedMesh ref={nodesRef} args={[geo.node, mats.nodes, 13]} renderOrder={8} />
      </group>
    </group>
  );
}
