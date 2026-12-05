import { Component, lazy, Suspense, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { HeartFallback } from './HeartFallback';
import { heartStore } from '../../state/heartStore';
import { stageLayer } from '../../state/stageLayer';

const HeartScene = lazy(() => import('./HeartScene'));

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function useHeartOpacity() {
  return useSyncExternalStore(
    (cb) => heartStore.subscribe(cb),
    () => heartStore.target.opacity,
  );
}

/**
 * One fixed, full-viewport stage behind every page. It holds the single 3D heart
 * (lazy-loaded after first paint) or a static illustration when WebGL is unavailable.
 * It never receives pointer events, so it cannot interfere with the interface.
 */
export function HeartStage() {
  const reduced = useReducedMotion() ?? false;
  const webgl = useMemo(hasWebGL, []);
  const elevated = useSyncExternalStore(stageLayer.subscribe, stageLayer.get);
  const opacity = useHeartOpacity();

  const fallback = <HeartFallback visible={opacity > 0.01} />;

  return (
    <div className={`heart-stage${elevated ? ' heart-stage--elevated' : ''}`} aria-hidden="true">
      {webgl ? (
        <SceneBoundary fallback={fallback}>
          <Suspense fallback={null}>
            <HeartScene reducedMotion={reduced} />
          </Suspense>
        </SceneBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
