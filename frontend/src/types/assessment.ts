/** The 13 predictor names exactly as the API expects them (briefer B.2.1). */
export const FEATURE_NAMES = [
  'age',
  'sex',
  'cp',
  'trestbps',
  'chol',
  'fbs',
  'thalach',
  'exang',
  'restecg',
  'oldpeak',
  'slope',
  'ca',
  'thal',
] as const;

export type FeatureName = (typeof FEATURE_NAMES)[number];

export type SectionId = 'patient' | 'clinical' | 'diagnostic';

export type FeatureKind = 'integer' | 'decimal' | 'category' | 'binary';

export interface FeatureOption {
  label: string;
  value: number;
}

export interface FeatureSchemaEntry {
  /** API field name (never changed). */
  name: FeatureName;
  /** User-facing label. */
  label: string;
  /** Short label for compact visuals (3D nodes, chips). */
  shortLabel: string;
  section: SectionId;
  kind: FeatureKind;
  options?: FeatureOption[];
  unit?: string;
  /** Helper text shown under the field / in the tooltip (briefer B.2.3). */
  help: string;
  /** Plain-language description for the About page and result tooltips. */
  description: string;
  step?: number;
  /**
   * Hard accepted range for numeric inputs (inclusive). Values outside it block submission.
   * Set slightly wider than the UCI Cleveland observed range so plausible patients are not rejected;
   * the narrower training-data range from model_card.json still drives the soft coverage warning.
   * The FastAPI schema must mirror these limits.
   */
  min?: number;
  max?: number;
}

/** A complete, validated record: every feature has a numeric code or value. */
export type AssessmentRecord = Record<FeatureName, number>;

/** Raw form state: strings straight from the inputs, '' when empty. */
export type FormValues = Record<FeatureName, string>;

export type FieldErrors = Partial<Record<FeatureName, string>>;
export type FieldWarnings = Partial<Record<FeatureName, string>>;
