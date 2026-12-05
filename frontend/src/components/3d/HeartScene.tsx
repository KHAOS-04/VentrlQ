import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HeartModel } from './HeartModel';
import { FEATURE_SCHEMA } from '../../config/featureSchema';
import { nodeLabelEls } from './labelRegistry';
import { heartStore } from '../../state/heartStore';

interface Props {
  reducedMotion: boolean;
}

/**
 * Pauses rendering entirely while the heart is hidden (e.g. behind light sections or on
 * pages that do not show it), and resumes as soon as a page asks for it again.
 */
function FrameGovernor({ reducedMotion }: Props) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let hideTimer: number | undefined;
    const apply = () => {
      window.clearTimeout(hideTimer);
      if (reducedMotion) {
        setFrameloop('demand');
        invalidate();
        return;
      }
      if (heartStore.target.opacity <= 0.001) {
        // Let the fade-out finish, then stop the render loop.
        hideTimer = window.setTimeout(() => setFrameloop('never'), 1600);
      } else {
        setFrameloop('always');
      }
    };
    apply();
    const unsub = heartStore.subscribe(apply);
    const onVis = () => (document.hidden ? setFrameloop('never') : apply());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      unsub();
      window.clearTimeout(hideTimer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reducedMotion, setFrameloop, invalidate]);
  return null;
}

/** Procedural studio reflections (no network fetch), generated once and disposed on unmount. */
function StudioEnvironment() {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      room.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function HeartScene({ reducedMotion }: Props) {
  const [narrow, setNarrow] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const lowPower = narrow || (navigator.hardwareConcurrency ?? 8) <= 4;

  return (
    <>
    <Canvas
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      camera={{ fov: 32, position: [0, 0, 7.8], near: 0.1, far: 50 }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      aria-hidden="true"
      style={{ pointerEvents: 'none' }}
    >
      <FrameGovernor reducedMotion={reducedMotion} />
      <ambientLight intensity={0.25} color="#9fc6dd" />
      <directionalLight position={[-3, 4, 5]} intensity={1.6} color="#f3f6fa" />
      <directionalLight position={[4, -1, -3]} intensity={0.9} color="#69D5CC" />
      <directionalLight position={[-4, -2, -2]} intensity={0.8} color="#327FA0" />
      <StudioEnvironment />
      <HeartModel quality={lowPower ? 'low' : 'high'} reducedMotion={reducedMotion} showLabels={!narrow} />
    </Canvas>
    {!narrow && (
      <div className="heart-labels">
        {FEATURE_SCHEMA.map((f, i) => (
          <div
            key={f.name}
            ref={(el) => {
              nodeLabelEls[i] = el;
            }}
            className="heart-node-label"
            style={{ opacity: 0 }}
          >
            {f.shortLabel}
          </div>
        ))}
      </div>
    )}
    </>
  );
}
