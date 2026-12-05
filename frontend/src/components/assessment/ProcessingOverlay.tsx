import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import s from './Assessment.module.css';
import { Button } from '../ui/Button';

export type ProcessingPhase = 'sending' | 'interpreting';

/**
 * Full-screen processing state. Every line reflects the real request state:
 * "Processing…" while POST /predict is in flight, "Preparing the model interpretation…"
 * only once a valid response has arrived. Nothing is shown that the API did not return.
 */
export function ProcessingOverlay({ phase, slow, onCancel }: { phase: ProcessingPhase; slow: boolean; onCancel: () => void }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
  }, []);

  const steps = [
    { label: 'Submission received', state: 'done' as const },
    { label: 'Processing cardiovascular data…', state: phase === 'sending' ? ('active' as const) : ('done' as const) },
    { label: 'Preparing the model interpretation…', state: phase === 'interpreting' ? ('active' as const) : ('todo' as const) },
  ];

  return (
    <>
      <motion.div
        className={s.overlayBackdrop}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.4 }}
        aria-hidden="true"
      />
      <motion.div
        ref={box}
        className={s.overlay}
        role="dialog"
        aria-modal="true"
        aria-labelledby="processing-title"
        tabIndex={-1}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : 0.15 }}
      >
        <div className={s.overlayPanel}>
          <p className="eyebrow eyebrow--dark">Analyzing</p>
          <h2 id="processing-title" className={s.overlayTitle}>
            {phase === 'sending' ? 'Processing cardiovascular data…' : 'Preparing the model interpretation…'}
          </h2>
          <ol className={s.steps} aria-live="polite">
            {steps.map((st) => (
              <li key={st.label} className={s[`step_${st.state}`]}>
                <span className={s.stepIcon} aria-hidden="true">
                  {st.state === 'done' ? (
                    <svg width="12" height="12" viewBox="0 0 12 12">
                      <path d="m2.5 6.2 2.2 2.2L9.5 3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : st.state === 'active' ? (
                    <span className={s.stepPulse} />
                  ) : null}
                </span>
                <span>
                  {st.label}
                  <span className="visually-hidden">
                    {st.state === 'done' ? ' (done)' : st.state === 'active' ? ' (in progress)' : ' (waiting)'}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          {slow && phase === 'sending' && (
            <p className={s.wake} role="status">
              Waking up the model service, this can take up to a minute.
            </p>
          )}
          <div className={s.overlayActions}>
            <Button variant="secondaryDark" size="small" onClick={onCancel} disabled={phase === 'interpreting'}>
              Cancel
            </Button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
