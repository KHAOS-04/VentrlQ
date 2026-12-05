import { FEATURE_SCHEMA, SCHEMA_BY_NAME } from '../config/featureSchema';
import {
  FEATURE_NAMES,
  type AssessmentRecord,
  type FeatureName,
  type FeatureSchemaEntry,
  type FieldErrors,
  type FieldWarnings,
  type FormValues,
} from '../types/assessment';
import type { ModelCard } from '../types/modelCard';

/**
 * Schema-driven validation (briefer B.2.4). Never clamps, rounds, recodes or substitutes.
 * Out-of-limit values are rejected with a message; they are never pulled back into range.
 */
export function emptyForm(): FormValues {
  return Object.fromEntries(FEATURE_NAMES.map((n) => [n, ''])) as FormValues;
}

const WHOLE = new Set<FeatureName>(['age', 'thalach', 'trestbps', 'chol']);

const REQUIRED: Record<FeatureName, string> = {
  age: 'Enter the age.',
  sex: 'Select the sex category.',
  cp: 'Select a chest pain type.',
  trestbps: 'Enter the resting blood pressure.',
  chol: 'Enter the serum cholesterol.',
  fbs: 'Choose yes or no for fasting blood sugar.',
  thalach: 'Enter the maximum heart rate achieved.',
  exang: 'Choose yes or no for exercise-induced angina.',
  restecg: 'Select a resting ECG result.',
  oldpeak: 'Enter the ST depression.',
  slope: 'Select an ST-segment slope.',
  ca: 'Select the number of major vessels.',
  thal: 'Select a thal result.',
};

export function validateField(name: FeatureName, raw: string): string | undefined {
  const e = SCHEMA_BY_NAME[name];
  const v = raw.trim();
  if (v === '') return REQUIRED[name];
  const n = Number(v);
  if (!Number.isFinite(n)) return 'Enter a number.';
  if (e.options) {
    if (!e.options.some((o) => o.value === n)) return 'Choose one of the listed options.';
    return undefined;
  }
  if (WHOLE.has(name) && !Number.isInteger(n)) return 'Use a whole number.';
  if (e.min !== undefined && e.max !== undefined && (n < e.min || n > e.max))
    return `Enter a value from ${formatLimit(e, e.min)} to ${formatLimit(e, e.max)}${limitUnit(e)}.`;
  return undefined;
}

/** "0.0" for decimal fields, "18" for whole-number fields. */
export function formatLimit(e: FeatureSchemaEntry, v: number): string {
  return e.kind === 'decimal' ? v.toFixed(1) : String(v);
}

function limitUnit(e: FeatureSchemaEntry): string {
  return e.unit && e.unit !== 'relative to rest' ? ` ${e.unit}` : '';
}

/** Help-text line for a field with hard limits, e.g. "Accepted range: 18–100 years." */
export function limitHint(e: FeatureSchemaEntry): string | undefined {
  if (e.min === undefined || e.max === undefined) return undefined;
  return `Accepted range: ${formatLimit(e, e.min)}–${formatLimit(e, e.max)}${limitUnit(e)}.`;
}

export function coverageWarning(name: FeatureName, raw: string, card: ModelCard | null): string | undefined {
  if (!card || raw.trim() === '') return undefined;
  const range = card.coverage[name];
  if (!range) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  if (n < range.min || n > range.max)
    return `This value is outside the range the model learned from (${range.min}–${range.max}). The result may be less reliable.`;
  return undefined;
}

export function validateAll(values: FormValues, card: ModelCard | null) {
  const errors: FieldErrors = {};
  const warnings: FieldWarnings = {};
  for (const f of FEATURE_SCHEMA) {
    const err = validateField(f.name, values[f.name]);
    if (err) errors[f.name] = err;
    else {
      const w = coverageWarning(f.name, values[f.name], card);
      if (w) warnings[f.name] = w;
    }
  }
  return { errors, warnings };
}

export function toRecord(values: FormValues): AssessmentRecord {
  return Object.fromEntries(FEATURE_NAMES.map((n) => [n, Number(values[n])])) as AssessmentRecord;
}

export function isFieldComplete(name: FeatureName, raw: string): boolean {
  return validateField(name, raw) === undefined;
}
