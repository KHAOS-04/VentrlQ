import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import s from './Results.module.css';
import { SCHEMA_BY_NAME, formatFeatureValue, FEATURE_SCHEMA, SECTIONS } from '../../config/featureSchema';
import { SCORE_CAPTION } from '../../config/content';
import type { ExplanationItem } from '../../types/prediction';
import type { AssessmentRecord, FeatureName } from '../../types/assessment';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Model score for class 1 on a 0–1 scale. Two decimals, never a percentage, never "risk". */
export function ProbabilityBar({ score }: { score: number }) {
  const reduced = useReducedMotion();
  const pct = `${score * 100}%`;
  return (
    <div className={s.scoreBlock}>
      <p className={s.scoreLabel}>
        Model score for class 1: <strong className="tabular">{score.toFixed(2)}</strong>
      </p>
      <div
        className={s.scoreTrack}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={Number(score.toFixed(2))}
        aria-label="Model score for class 1"
        aria-valuetext={`${score.toFixed(2)} on a scale from 0 to 1`}
      >
        <span className={s.scoreHalf} aria-hidden="true" />
        <motion.span
          className={s.scoreMarker}
          style={{ left: pct }}
          initial={reduced ? false : { opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE, delay: 0.6 }}
          aria-hidden="true"
        />
      </div>
      <div className={s.scoreScale} aria-hidden="true">
        <span>0</span>
        <span>0.5</span>
        <span>1</span>
      </div>
      <p className={s.scoreCaption}>{SCORE_CAPTION}</p>
    </div>
  );
}

function directionText(c: number) {
  return c > 0
    ? 'pushed the model’s output toward class 1 (angiographic heart disease recorded)'
    : c < 0
      ? 'pushed the model’s output toward class 0 (no angiographic heart disease recorded)'
      : 'had no measurable effect on this prediction';
}

/**
 * Top SHAP contributions exactly as returned by the API, in the API's order.
 * Right (Clinical Blue) = toward class 1; left (Pulse Teal on navy) = toward class 0.
 * Bar length is relative to the largest contribution in this list.
 */
export function SHAPExplanation({
  items,
  active,
  onActive,
}: {
  items: ExplanationItem[];
  active: FeatureName | null;
  onActive: (f: FeatureName | null) => void;
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState<FeatureName | null>(null);
  const max = Math.max(...items.map((i) => Math.abs(i.contribution)), 1e-9);
  const baseId = useId();

  return (
    <div className={s.shapCard}>
      <div className={s.shapAxisHead} aria-hidden="true">
        <span>← toward class 0</span>
        <span>toward class 1 →</span>
      </div>
      <ol className={s.shapList}>
        {items.map((item, i) => {
          const entry = SCHEMA_BY_NAME[item.feature];
          const w = (Math.abs(item.contribution) / max) * 50;
          const pos = item.contribution > 0;
          const isOpen = open === item.feature;
          const panelId = `${baseId}-${item.feature}`;
          return (
            <li
              key={item.feature}
              className={`${s.shapRow} ${active === item.feature ? s.shapRowActive : ''}`}
              onMouseEnter={() => onActive(item.feature)}
              onMouseLeave={() => onActive(null)}
            >
              <button
                type="button"
                className={s.shapButton}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : item.feature)}
                onFocus={() => onActive(item.feature)}
                onBlur={() => onActive(null)}
              >
                <span className={s.shapRank} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={s.shapText}>
                  <span className={s.shapName}>{entry.label}</span>
                  <span className={s.shapValue}>{formatFeatureValue(item.feature, item.value)}</span>
                </span>
                <span className={s.shapBar} aria-hidden="true">
                  <span className={s.shapZero} />
                  <motion.span
                    className={pos ? s.shapPos : s.shapNeg}
                    style={{ width: `${w}%`, [pos ? 'left' : 'right']: '50%', transformOrigin: pos ? 'left' : 'right' }}
                    initial={reduced ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: EASE }}
                  />
                </span>
                <span className="visually-hidden">
                  {pos ? 'Toward class 1' : item.contribution < 0 ? 'Toward class 0' : 'No effect'}, relative size{' '}
                  {Math.round((Math.abs(item.contribution) / max) * 100)} of 100.
                </span>
                <span className={s.shapChevron} aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 14 14" style={{ transform: isOpen ? 'rotate(180deg)' : undefined }}>
                    <path d="m3.5 5.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    className={s.shapDetail}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: EASE }}
                  >
                    <div className={s.shapDetailInner}>
                      <p>
                        <strong>
                          {entry.label}: {formatFeatureValue(item.feature, item.value)}
                        </strong>{' '}
                        {directionText(item.contribution)}.
                      </p>
                      <p className={s.shapMeaning}>{entry.description}</p>
                      <p className={s.shapRaw}>
                        SHAP contribution: <span className="tabular">{item.contribution > 0 ? '+' : ''}{item.contribution.toFixed(3)}</span>{' '}
                        (in the model’s output units, not a percentage)
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
      <div className={s.shapLegend}>
        <span>
          <i className={s.legNeg} aria-hidden="true" /> Pushed toward class 0
        </span>
        <span>
          <i className={s.legPos} aria-hidden="true" /> Pushed toward class 1
        </span>
      </div>
    </div>
  );
}

/** The full submitted record, linking each input to its role in the explanation. */
export function RecordView({
  input,
  items,
  active,
  onActive,
}: {
  input: AssessmentRecord;
  items: ExplanationItem[];
  active: FeatureName | null;
  onActive: (f: FeatureName | null) => void;
}) {
  const byName = new Map(items.map((it, i) => [it.feature, { ...it, rank: i + 1 }]));
  return (
    <div className={s.record}>
      {SECTIONS.map((sec) => (
        <div key={sec.id} className={s.recordGroup}>
          <h3 className={s.recordHead}>
            {sec.letter}. {sec.title}
          </h3>
          <ul className={s.recordList}>
            {FEATURE_SCHEMA.filter((f) => f.section === sec.id).map((f) => {
              const ex = byName.get(f.name);
              const dir = ex ? (ex.contribution > 0 ? s.chipPos : ex.contribution < 0 ? s.chipNeg : '') : '';
              return (
                <li
                  key={f.name}
                  className={`${s.chip} ${ex ? s.chipTop : ''} ${dir} ${active === f.name ? s.chipActive : ''}`}
                  onMouseEnter={() => ex && onActive(f.name)}
                  onMouseLeave={() => ex && onActive(null)}
                >
                  <span className={s.chipLabel}>{f.label}</span>
                  <span className={s.chipValue}>{formatFeatureValue(f.name, input[f.name])}</span>
                  {ex && (
                    <span className={s.chipRank}>
                      #{ex.rank}
                      <span className="visually-hidden">
                        {' '}
                        in the explanation, {ex.contribution > 0 ? 'toward class 1' : 'toward class 0'}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
