import { AnimatePresence, motion } from 'framer-motion';
import s from './Assessment.module.css';
import type { FeatureSchemaEntry } from '../../types/assessment';
import { Tooltip } from '../ui/Tooltip';
import { limitHint } from '../../utils/validation';

interface FieldProps {
  entry: FeatureSchemaEntry;
  value: string;
  error?: string;
  warning?: string;
  disabled?: boolean;
  onChange: (v: string) => void;
  onBlur: () => void;
  complete: boolean;
}

const ids = (name: string) => ({
  input: `field-${name}`,
  help: `field-${name}-help`,
  error: `field-${name}-error`,
  warning: `field-${name}-warning`,
});

function describedBy(name: string, error?: string, warning?: string) {
  const i = ids(name);
  return [i.help, error ? i.error : '', warning ? i.warning : ''].filter(Boolean).join(' ');
}

function Messages({ name, error, warning }: { name: string; error?: string; warning?: string }) {
  const i = ids(name);
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          key="e"
          id={i.error}
          className={s.error}
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
        >
          <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 5.8v5.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="10" cy="14" r="1.1" fill="currentColor" />
          </svg>
          {error}
        </motion.p>
      )}
      {!error && warning && (
        <motion.p
          key="w"
          id={i.warning}
          className={s.warning}
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
        >
          <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 2.8 18 16.6H2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M10 8v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span>
            <span className="visually-hidden">Coverage warning: </span>
            {warning}
          </span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function LabelRow({ entry, complete, htmlFor, asLegend }: { entry: FeatureSchemaEntry; complete: boolean; htmlFor?: string; asLegend?: boolean }) {
  const content = (
    <>
      <span>{entry.label}</span>
      <span className={s.required} aria-hidden="true">
        *
      </span>
      <span className="visually-hidden"> (required)</span>
      {entry.unit && entry.unit !== 'relative to rest' && <span className={s.unit}>{entry.unit}</span>}
    </>
  );
  return (
    <div className={s.labelRow}>
      {asLegend ? (
        <legend className={s.label}>{content}</legend>
      ) : (
        <label className={s.label} htmlFor={htmlFor}>
          {content}
        </label>
      )}
      <span className={s.labelTools}>
        <span className={`${s.done} ${complete ? s.doneOn : ''}`} aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="m2.5 6.2 2.2 2.2L9.5 3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <Tooltip text={entry.description} label={entry.label} />
      </span>
    </div>
  );
}

export function NumberField({ entry, value, error, warning, disabled, onChange, onBlur, complete }: FieldProps) {
  const i = ids(entry.name);
  return (
    <div className={`${s.field} ${error ? s.fieldError : ''} ${complete ? s.fieldComplete : ''}`}>
      <LabelRow entry={entry} complete={complete} htmlFor={i.input} />
      <div className={s.control}>
        <input
          id={i.input}
          name={entry.name}
          type="number"
          inputMode={entry.kind === 'decimal' ? 'decimal' : 'numeric'}
          step={entry.step ?? 1}
          min={entry.min}
          max={entry.max}
          className={s.input}
          value={value}
          disabled={disabled}
          required
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(entry.name, error, warning)}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
        />
        {entry.unit && entry.unit !== 'relative to rest' && (
          <span className={s.suffix} aria-hidden="true">
            {entry.unit}
          </span>
        )}
      </div>
      <p id={i.help} className={s.help}>
        {entry.help}
        {entry.name === 'oldpeak' && ' Depression relative to rest, in 0.1 steps.'}
        {limitHint(entry) && ` ${limitHint(entry)}`}
      </p>
      <Messages name={entry.name} error={error} warning={warning} />
    </div>
  );
}

export function SelectField({ entry, value, error, warning, disabled, onChange, onBlur, complete }: FieldProps) {
  const i = ids(entry.name);
  return (
    <div className={`${s.field} ${error ? s.fieldError : ''} ${complete ? s.fieldComplete : ''}`}>
      <LabelRow entry={entry} complete={complete} htmlFor={i.input} />
      <div className={s.control}>
        <select
          id={i.input}
          name={entry.name}
          className={`${s.input} ${s.select} ${value === '' ? s.placeholder : ''}`}
          value={value}
          disabled={disabled}
          required
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(entry.name, error, warning)}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        >
          <option value="">Select…</option>
          {entry.options!.map((o) => (
            <option key={o.value} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
        <svg className={s.chevron} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="m3.5 5.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p id={i.help} className={s.help}>
        {entry.help}
      </p>
      <Messages name={entry.name} error={error} />
    </div>
  );
}

export function YesNoField({ entry, value, error, disabled, onChange, onBlur, complete }: FieldProps) {
  const i = ids(entry.name);
  return (
    <fieldset
      className={`${s.field} ${s.fieldset} ${error ? s.fieldError : ''} ${complete ? s.fieldComplete : ''}`}
      aria-describedby={describedBy(entry.name, error)}
      aria-invalid={error ? true : undefined}
      id={i.input}
      tabIndex={-1}
    >
      <LabelRow entry={entry} complete={complete} asLegend />
      <div className={s.segmented} role="radiogroup" aria-required="true">
        {entry.options!.map((o) => {
          const checked = value === String(o.value);
          return (
            <label key={o.value} className={`${s.segment} ${checked ? s.segmentOn : ''}`}>
              <input
                type="radio"
                name={entry.name}
                value={String(o.value)}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(String(o.value))}
                onBlur={onBlur}
                className={s.radio}
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
      <p id={i.help} className={s.help}>
        {entry.help}
      </p>
      <Messages name={entry.name} error={error} />
    </fieldset>
  );
}
