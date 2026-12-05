import { useEffect, useRef, type RefObject } from 'react';
import { useInView, useScroll, useMotionValueEvent, type MotionValue } from 'framer-motion';
import { heartStore, type HeartPresetName, type HeartTarget } from '../state/heartStore';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · VentrIQ` : 'VentrIQ · Decoding Heart Health Through Data.';
  }, [title]);
}

/** Apply a heart preset while a section occupies the middle of the viewport. */
export function useHeartSection(
  ref: RefObject<HTMLElement | null>,
  preset: HeartPresetName,
  extra?: Partial<HeartTarget>,
) {
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' });
  const extraRef = useRef(extra);
  extraRef.current = extra;
  useEffect(() => {
    if (inView) heartStore.preset(preset, extraRef.current);
  }, [inView, preset]);
  return inView;
}

/** Scroll progress (0–1) through a tall section, start-to-end. */
export function useSectionProgress(ref: RefObject<HTMLElement | null>, onChange: (p: number) => void) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', onChange);
  return scrollYProgress as MotionValue<number>;
}
