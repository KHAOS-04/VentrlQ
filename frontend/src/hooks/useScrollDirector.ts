import { useEffect, useRef, type RefObject } from 'react';

export interface DirectedSection {
  ref: RefObject<HTMLElement | null>;
  /** Called with the section's local progress (0 at its top, 1 at its bottom) while it holds the viewport centre. */
  onProgress: (p: number) => void;
}

/**
 * One rAF-throttled scroll listener per page. The section containing the viewport's centre line
 * "directs" the 3D scene, so camera and heart state always follow the narrative in order.
 */
export function useScrollDirector(sections: DirectedSection[]) {
  const list = useRef(sections);
  list.current = sections;

  useEffect(() => {
    let frame = 0;
    const run = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      for (const s of list.current) {
        const el = s.ref.current;
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          // For tall sticky sections, progress spans the scrollable distance.
          const scrollable = Math.max(1, r.height - window.innerHeight);
          const p = r.height > window.innerHeight * 1.2 ? -r.top / scrollable : (mid - r.top) / r.height;
          s.onProgress(Math.min(1, Math.max(0, p)));
          break;
        }
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ramp = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
