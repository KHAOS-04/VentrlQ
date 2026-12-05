import { forwardRef, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import s from './Assessment.module.css';
import { SCHEMA_BY_NAME, SECTIONS, FEATURE_SCHEMA } from '../../config/featureSchema';
import type { FeatureName, FieldErrors, SectionId } from '../../types/assessment';
import type { ModelCard } from '../../types/modelCard';
import type { HealthStatus } from '../../services/predictionService';

/* ---------- Section card ---------- */
export function AssessmentSection({
  id,
  letter,
  title,
  intro,
  done,
  total,
  children,
}: {
  id: SectionId;
  letter: string;
  title: string;
  intro?: string;
  done: number;
  total: number;
  children: ReactNode;
}) {
  const complete = done === total;
  return (
    <motion.section
      id={`section-${id}`}
      className={`${s.section} ${complete ? s.sectionComplete : ''}`}
      aria-labelledby={`section-${id}-title`}
      initial={false}
    >
      <header className={s.sectionHead}>
        <span className={s.sectionLetter} aria-hidden="true">
          {complete ? (
            <svg width="16" height="16" viewBox="0 0 12 12">
              <path d="m2.5 6.2 2.2 2.2L9.5 3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            letter
          )}
        </span>
        <div>
          <h2 id={`section-${id}-title`} className={s.sectionTitle}>
            <span className="visually-hidden">Section {letter}: </span>
            {title}
          </h2>
          {intro && <p className={s.sectionIntro}>{intro}</p>}
        </div>
        <span className={s.sectionCount} aria-label={`${done} of ${total} fields complete`}>
          {done}/{total}
        </span>
      </header>
      <div className={s.grid}>{children}</div>
    </motion.section>
  );
}

/* ---------- Progress indicator ---------- */
export function ProgressIndicator({ complete }: { complete: Record<FeatureName, boolean> }) {
  const reduced = useReducedMotion();
  const done = Object.values(complete).filter(Boolean).length;
  const R = 46;
  return (
    <div className={s.progress}>
      <div className={s.ring} role="img" aria-label={`${done} of 13 fields complete`}>
        <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
          <circle cx="60" cy="60" r={R} fill="none" stroke="#DCE8F0" strokeWidth="1" />
          <motion.circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            stroke="#327FA0"
            strokeWidth="2"
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            initial={false}
            animate={{ pathLength: done / 13 }}
            transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
          {FEATURE_SCHEMA.map((f, i) => {
            const a = (i / 13) * Math.PI * 2 - Math.PI / 2;
            const on = complete[f.name];
            return (
              <circle
                key={f.name}
                cx={60 + Math.cos(a) * R}
                cy={60 + Math.sin(a) * R}
                r={on ? 4 : 3}
                fill={on ? '#69D5CC' : '#fff'}
                stroke={on ? '#1D4262' : '#b9cddc'}
                strokeWidth="1.2"
                style={{ transition: 'all 300ms' }}
              />
            );
          })}
        </svg>
        <div className={s.ringLabel}>
          <strong className="tabular">{done}</strong>
          <span>of 13</span>
        </div>
      </div>
      <ol className={s.progressList}>
        {SECTIONS.map((sec) => {
          const fields = FEATURE_SCHEMA.filter((f) => f.section === sec.id);
          const n = fields.filter((f) => complete[f.name]).length;
          const isDone = n === fields.length;
          return (
            <li key={sec.id} className={isDone ? s.progressDone : n > 0 ? s.progressPartial : ''}>
              <a href={`#section-${sec.id}`}>
                <span className={s.progressDot} aria-hidden="true" />
                <span className={s.progressName}>
                  {sec.letter}. {sec.title}
                </span>
                <span className={`${s.progressCount} tabular`}>
                  {n}/{fields.length}
                  <span className="visually-hidden"> complete</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------- Sample record menu ---------- */
export function SampleRecordMenu({
  card,
  disabled,
  onLoad,
}: {
  card: ModelCard | null;
  disabled?: boolean;
  onLoad: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const samples = card?.samples ?? [];

  useEffect(() => {
    if (open) items.current[active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(`[data-menu="${menuId}"]`)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open, menuId]);

  if (!card) {
    return (
      <div className={s.sampleWrap}>
        <button type="button" className={s.sampleButton} disabled aria-describedby={`${menuId}-why`}>
          Load Sample Record
        </button>
        <p id={`${menuId}-why`} className={s.sampleNote}>
          Sample records appear once the notebook’s <code>model_card.json</code> is added.
        </p>
      </div>
    );
  }

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) btn.current?.focus();
  };

  return (
    <div className={s.sampleWrap} data-menu={menuId}>
      <button
        ref={btn}
        type="button"
        className={s.sampleButton}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        onClick={() => {
          setActive(0);
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setActive(e.key === 'ArrowDown' ? 0 : samples.length - 1);
            setOpen(true);
          }
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M5 6h6M5 8.5h6M5 11h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        Load Sample Record
        <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 200ms' }}>
          <path d="m3.5 5.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <motion.div
          id={menuId}
          role="menu"
          aria-label="Sample records"
          className={s.menu}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              close();
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => (a + 1) % samples.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => (a - 1 + samples.length) % samples.length);
            } else if (e.key === 'Home') {
              e.preventDefault();
              setActive(0);
            } else if (e.key === 'End') {
              e.preventDefault();
              setActive(samples.length - 1);
            } else if (e.key === 'Tab') {
              close(false);
            }
          }}
        >
          <p className={s.menuNote} aria-hidden="true">
            Educational examples from the dataset test set
          </p>
          {samples.map((smp, i) => (
            <button
              key={smp.id}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={i === active ? 0 : -1}
              className={s.menuItem}
              onClick={() => {
                onLoad(smp.id);
                close();
              }}
            >
              <span className={s.menuTitle}>Sample record {smp.id} (dataset test set)</span>
              <span className={s.menuMeta}>
                Age {smp.values.age} · {SCHEMA_BY_NAME.sex.options!.find((o) => o.value === smp.values.sex)?.label} ·{' '}
                {SCHEMA_BY_NAME.cp.options!.find((o) => o.value === smp.values.cp)?.label}
              </span>
            </button>
          ))}
        </motion.div>
      )}
    </div>
  );
}

/* ---------- Error summary ---------- */
export const FormErrorSummary = forwardRef<HTMLDivElement, { errors: FieldErrors; extra?: string[] }>(
  function FormErrorSummary({ errors, extra = [] }, ref) {
    const entries = Object.entries(errors) as [FeatureName, string][];
    const count = entries.length + extra.length;
    return (
      <motion.div
        ref={ref}
        className={s.summary}
        role="alert"
        tabIndex={-1}
        aria-labelledby="error-summary-title"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <p id="error-summary-title" className={s.summaryTitle}>
          {count === 1 ? 'There is 1 problem to fix' : `There are ${count} problems to fix`}
        </p>
        <ul>
          {entries.map(([name, msg]) => (
            <li key={name}>
              <a
                href={`#field-${name}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(`field-${name}`);
                  el?.scrollIntoView({ block: 'center' });
                  const focusable =
                    el?.tagName === 'FIELDSET' ? el.querySelector<HTMLInputElement>('input:not([disabled])') : el;
                  (focusable as HTMLElement | null)?.focus({ preventScroll: true });
                }}
              >
                {SCHEMA_BY_NAME[name].label}: {msg}
              </a>
            </li>
          ))}
          {extra.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </motion.div>
    );
  },
);

/* ---------- Service status ---------- */
export function ServiceStatus({ status }: { status: HealthStatus }) {
  const text: Record<HealthStatus, string> = {
    checking: 'Connecting to the model service…',
    online: 'Model service online',
    offline: 'Model service not reachable yet',
    unconfigured: 'Model service address not configured',
  };
  return (
    <p className={`${s.status} ${s[`status_${status}`]}`} role="status">
      <span className={s.statusDot} aria-hidden="true" />
      {text[status]}
    </p>
  );
}
