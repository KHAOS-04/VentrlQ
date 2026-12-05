import { motion, useReducedMotion } from 'framer-motion';
import s from './Visuals.module.css';
import { FEATURE_SCHEMA } from '../../config/featureSchema';

const EASE = [0.22, 1, 0.36, 1] as const;

/** A calm ECG trace that draws itself once, then breathes. */
export function EcgLine({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const d =
    'M0 40 H180 l10 -6 l8 6 H250 l6 4 l8 -34 l9 52 l7 -22 h12 l10 -8 l12 8 H520 l10 -6 l8 6 H590 l6 4 l8 -34 l9 52 l7 -22 h12 l10 -8 l12 8 H860 l10 -6 l8 6 H930 l6 4 l8 -34 l9 52 l7 -22 h12 l10 -8 l12 8 H1200';
  return (
    <svg className={className} viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke="rgba(105,213,204,0.12)" strokeWidth="1.2" />
      <motion.path
        d={d}
        fill="none"
        stroke="#69D5CC"
        strokeWidth="1.4"
        strokeLinecap="round"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.75 }}
        transition={{ duration: 2.6, ease: 'easeInOut', delay: 0.6 }}
      />
    </svg>
  );
}

/** Stage 1: thirteen labelled fields fill in, one after another. */
export function InputVisual() {
  const reduced = useReducedMotion();
  return (
    <div className={s.inputVisual} role="img" aria-label="Illustration: the 13 form fields being filled in">
      {FEATURE_SCHEMA.map((f, i) => (
        <div key={f.name} className={s.inputRow}>
          <span className={s.inputLabel}>{f.shortLabel}</span>
          <span className={s.inputTrack}>
            <motion.span
              className={s.inputFill}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.1 + i * 0.07, duration: 0.5, ease: EASE }}
              style={{ width: `${38 + ((i * 37) % 50)}%` }}
            />
          </span>
          <motion.span
            className={s.inputCheck}
            initial={reduced ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + i * 0.07 }}
          >
            ✓
          </motion.span>
        </div>
      ))}
    </div>
  );
}

/** Stage 2: inputs flow through the saved preprocessing pipeline into the trained model. */
export function AnalysisVisual() {
  const reduced = useReducedMotion();
  const ys = Array.from({ length: 13 }, (_, i) => 22 + i * 18);
  return (
    <svg className={s.analysisVisual} viewBox="0 0 520 280" role="img" aria-label="Illustration: 13 inputs pass through preprocessing and the trained model to an output score">
      {ys.map((y, i) => (
        <g key={i}>
          <path d={`M24 ${y} C120 ${y} 120 140 196 140`} fill="none" stroke="rgba(105,213,204,0.18)" strokeWidth="1" />
          {!reduced && (
            <motion.circle
              r="2.4"
              fill="#69D5CC"
              initial={{ offsetDistance: '0%', opacity: 0 }}
              animate={{ offsetDistance: '100%', opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.8, delay: i * 0.12, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
              style={{ offsetPath: `path("M24 ${y} C120 ${y} 120 140 196 140")` }}
            />
          )}
          <circle cx="24" cy={y} r="3" fill="#1D4262" stroke="#69D5CC" strokeWidth="1" />
        </g>
      ))}
      <rect x="196" y="104" width="112" height="72" rx="10" fill="rgba(29,66,98,0.6)" stroke="rgba(105,213,204,0.45)" />
      <text x="252" y="136" textAnchor="middle" className={s.svgLabel}>Saved</text>
      <text x="252" y="154" textAnchor="middle" className={s.svgLabel}>preprocessing</text>
      <path d="M308 140 H352" stroke="rgba(105,213,204,0.5)" strokeWidth="1.2" />
      <rect x="352" y="104" width="96" height="72" rx="10" fill="rgba(50,127,160,0.35)" stroke="#69D5CC" />
      <text x="400" y="136" textAnchor="middle" className={s.svgLabel}>Trained</text>
      <text x="400" y="154" textAnchor="middle" className={s.svgLabel}>model</text>
      <path d="M448 140 H486" stroke="rgba(105,213,204,0.5)" strokeWidth="1.2" />
      <motion.circle
        cx="496"
        cy="140"
        r="10"
        fill="none"
        stroke="#69D5CC"
        strokeWidth="1.4"
        animate={reduced ? undefined : { r: [8, 12, 8], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <text x="496" y="176" textAnchor="middle" className={s.svgSmall}>class</text>
    </svg>
  );
}

/** Stage 3: the layout of a result. Explicitly schematic: no names, values or scores. */
export function ResultVisual() {
  const reduced = useReducedMotion();
  const bars = [0.82, -0.6, 0.45, -0.32, 0.2];
  return (
    <div className={s.resultVisual} role="img" aria-label="Schematic of the results layout: a model score bar and five explanation bars. Illustration only, no data.">
      <p className={s.resultNote}>Schematic layout · no data</p>
      <div className={s.resultHead}>
        <span className={s.ghostLine} style={{ width: '70%' }} />
        <span className={s.ghostLine} style={{ width: '46%', opacity: 0.5 }} />
      </div>
      <div className={s.scoreAxis}>
        <span>0</span>
        <div className={s.scoreTrack}>
          <motion.span
            className={s.scoreMarker}
            initial={reduced ? false : { left: '0%' }}
            animate={{ left: '58%' }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
          />
        </div>
        <span>1</span>
      </div>
      <div className={s.divBars}>
        {bars.map((b, i) => (
          <div key={i} className={s.divRow}>
            <span className={s.ghostLine} style={{ width: 70 }} />
            <div className={s.divTrack}>
              <span className={s.divAxis} />
              <motion.span
                className={b > 0 ? s.divPos : s.divNeg}
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.6, ease: EASE }}
                style={{ width: `${Math.abs(b) * 50}%`, [b > 0 ? 'left' : 'right']: '50%', transformOrigin: b > 0 ? 'left' : 'right' }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className={s.legend}>
        <span><i className={s.legNeg} /> toward class 0</span>
        <span><i className={s.legPos} /> toward class 1</span>
      </div>
    </div>
  );
}

/** Small line-art motifs that draw in when their card enters the viewport. */
export function ExploreMotif({ kind }: { kind: 'ecg' | 'boundary' | 'bars' | 'grid' }) {
  const reduced = useReducedMotion();
  const draw = {
    initial: reduced ? false : { pathLength: 0 },
    whileInView: { pathLength: 1 },
    viewport: { once: true },
    transition: { duration: 1.4, ease: 'easeInOut' as const },
  };
  return (
    <svg className={s.motif} viewBox="0 0 160 64" aria-hidden="true">
      {kind === 'ecg' && (
        <motion.path {...draw} d="M0 34 H48 l6 -4 l6 4 H74 l4 3 l6 -26 l7 40 l6 -18 h10 l8 -6 l9 6 H160" fill="none" stroke="#1D4262" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {kind === 'boundary' && (
        <>
          {[
            [18, 14], [34, 26], [22, 42], [46, 12], [58, 36], [40, 52], [96, 18], [112, 40], [128, 22], [140, 48], [104, 54], [122, 8],
          ].map(([x, y], i) => (
            <motion.circle key={i} cx={x} cy={y} r="3.2" fill={i < 6 ? '#69D5CC' : '#327FA0'} stroke={i < 6 ? '#2a8f86' : 'none'} initial={reduced ? false : { scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} />
          ))}
          <motion.path {...draw} d="M70 0 C 84 20, 62 40, 86 64" fill="none" stroke="#1D4262" strokeWidth="1.6" strokeDasharray="0" />
        </>
      )}
      {kind === 'bars' && (
        <>
          <line x1="80" y1="2" x2="80" y2="62" stroke="#DCE8F0" />
          {[[-48, 8], [34, 20], [-26, 32], [20, 44], [-12, 56]].map(([w, y], i) => (
            <motion.rect
              key={i}
              x={w < 0 ? 80 + w : 80}
              y={y - 4}
              width={Math.abs(w)}
              height="7"
              rx="2"
              fill={w < 0 ? '#69D5CC' : '#327FA0'}
              initial={reduced ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 + i * 0.08, duration: 0.6 }}
              style={{ transformOrigin: w < 0 ? '80px 0' : '80px 0', transformBox: 'view-box' }}
            />
          ))}
        </>
      )}
      {kind === 'grid' && (
        <>
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 9 }, (_, c) => (
              <motion.rect
                key={`${r}-${c}`}
                x={4 + c * 17}
                y={4 + r * 12}
                width="13"
                height="8"
                rx="1.5"
                fill={(r * 9 + c) % 7 === 0 ? '#327FA0' : '#DCE8F0'}
                initial={reduced ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: (r * 9 + c) * 0.012 }}
              />
            )),
          )}
        </>
      )}
    </svg>
  );
}
