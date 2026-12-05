import type { FeatureName, FeatureSchemaEntry, SectionId } from '../types/assessment';

/**
 * Single source of truth for the 13 inputs (briefer C.4).
 * The form, validation, sample loader, Results labels and About page all read from here.
 * Hard input limits (min/max) live here and are enforced by validation.ts, the input attributes and the API.
 * They are set a little wider than the UCI Cleveland observed range (noted in the inline comments).
 * Coverage ranges (soft warnings) are NOT stored here: they come from model_card.json.coverage.
 */
export const FEATURE_SCHEMA: FeatureSchemaEntry[] = [
  {
    name: 'age',
    label: 'Age',
    shortLabel: 'Age',
    section: 'patient',
    kind: 'integer',
    unit: 'years',
    help: 'Age in whole years.',
    description: 'The age of the person in the record, in years.',
    min: 18, // Cleveland observed 29–77
    max: 100,
  },
  {
    name: 'sex',
    label: 'Sex (dataset category)',
    shortLabel: 'Sex',
    section: 'patient',
    kind: 'category',
    options: [
      { label: 'Female', value: 0 },
      { label: 'Male', value: 1 },
    ],
    help: 'Sex as recorded in the dataset’s two categories.',
    description: 'Sex as recorded in the original dataset, coded 0 for female and 1 for male.',
  },
  {
    name: 'cp',
    label: 'Chest pain type',
    shortLabel: 'Chest pain',
    section: 'clinical',
    kind: 'category',
    options: [
      { label: 'Typical angina', value: 1 },
      { label: 'Atypical angina', value: 2 },
      { label: 'Non-anginal pain', value: 3 },
      { label: 'Asymptomatic', value: 4 },
    ],
    help: 'Type of chest pain recorded in the clinical record.',
    description:
      'The kind of chest pain noted in the clinical record. The codes are categories, not a scale: code 4 is not “twice” code 2.',
  },
  {
    name: 'trestbps',
    label: 'Resting blood pressure',
    shortLabel: 'Resting BP',
    section: 'clinical',
    kind: 'integer',
    unit: 'mmHg',
    help: 'Resting blood pressure on admission, in mmHg.',
    description: 'Blood pressure measured at rest when the patient was admitted, in millimetres of mercury.',
    min: 80, // Cleveland observed 94–200
    max: 220,
  },
  {
    name: 'chol',
    label: 'Serum cholesterol',
    shortLabel: 'Cholesterol',
    section: 'clinical',
    kind: 'integer',
    unit: 'mg/dL',
    help: 'Serum cholesterol, in mg/dL.',
    description: 'The amount of cholesterol in the blood serum, in milligrams per decilitre.',
    min: 100, // Cleveland observed 126–564
    max: 600,
  },
  {
    name: 'fbs',
    label: 'Fasting blood sugar > 120 mg/dL',
    shortLabel: 'Fasting sugar',
    section: 'clinical',
    kind: 'binary',
    options: [
      { label: 'No', value: 0 },
      { label: 'Yes', value: 1 },
    ],
    help: 'Whether fasting blood sugar was above 120 mg/dL.',
    description: 'Whether fasting blood sugar was above 120 mg/dL (yes = 1, no = 0).',
  },
  {
    name: 'thalach',
    label: 'Maximum heart rate achieved',
    shortLabel: 'Max heart rate',
    section: 'clinical',
    kind: 'integer',
    unit: 'bpm',
    help: 'Results of an exercise stress test, from a clinical record. Do not estimate these.',
    description: 'The highest heart rate reached during the exercise stress test, in beats per minute.',
    min: 60, // Cleveland observed 71–202
    max: 220,
  },
  {
    name: 'exang',
    label: 'Exercise-induced angina',
    shortLabel: 'Exercise angina',
    section: 'clinical',
    kind: 'binary',
    options: [
      { label: 'No', value: 0 },
      { label: 'Yes', value: 1 },
    ],
    help: 'Results of an exercise stress test, from a clinical record. Do not estimate these.',
    description: 'Whether chest pain (angina) was brought on by exercise during the stress test.',
  },
  {
    name: 'restecg',
    label: 'Resting ECG result',
    shortLabel: 'Resting ECG',
    section: 'diagnostic',
    kind: 'category',
    options: [
      { label: 'Normal', value: 0 },
      { label: 'ST-T wave abnormality', value: 1 },
      { label: 'Probable or definite left ventricular hypertrophy', value: 2 },
    ],
    help: 'Classification of the resting electrocardiogram, from a clinical record.',
    description: 'How the resting electrocardiogram (ECG) was classified in the clinical record.',
  },
  {
    name: 'oldpeak',
    label: 'ST depression (oldpeak)',
    shortLabel: 'ST depression',
    section: 'diagnostic',
    kind: 'decimal',
    step: 0.1,
    unit: 'relative to rest',
    help: 'Results of an exercise stress test, from a clinical record. Do not estimate these.',
    description:
      'How far the ST segment of the ECG dropped during exercise compared with rest. Recorded with one decimal place.',
    min: 0, // Cleveland observed 0–6.2
    max: 7,
  },
  {
    name: 'slope',
    label: 'ST-segment slope',
    shortLabel: 'ST slope',
    section: 'diagnostic',
    kind: 'category',
    options: [
      { label: 'Upsloping', value: 1 },
      { label: 'Flat', value: 2 },
      { label: 'Downsloping', value: 3 },
    ],
    help: 'Results of an exercise stress test, from a clinical record. Do not estimate these.',
    description: 'The shape of the ST segment at peak exercise on the ECG.',
  },
  {
    name: 'ca',
    label: 'Major vessels observed by fluoroscopy',
    shortLabel: 'Vessels (ca)',
    section: 'diagnostic',
    kind: 'category',
    options: [
      { label: '0', value: 0 },
      { label: '1', value: 1 },
      { label: '2', value: 2 },
      { label: '3', value: 3 },
    ],
    help: 'Number of major vessels (0–3) coloured by fluoroscopy, from a clinical record.',
    description: 'How many of the major blood vessels (0 to 3) were coloured by fluoroscopy.',
  },
  {
    name: 'thal',
    label: 'Thal (thallium stress test) result',
    shortLabel: 'Thal',
    section: 'diagnostic',
    kind: 'category',
    options: [
      { label: 'Normal', value: 3 },
      { label: 'Fixed defect', value: 6 },
      { label: 'Reversible defect', value: 7 },
    ],
    help: 'Result of a thallium stress test, from a clinical record.',
    description: 'The result of a thallium heart scan taken during the stress test.',
  },
];

export const SECTIONS: { id: SectionId; letter: string; title: string; intro?: string }[] = [
  { id: 'patient', letter: 'A', title: 'Patient Information' },
  { id: 'clinical', letter: 'B', title: 'Clinical Measurements and Symptoms' },
  {
    id: 'diagnostic',
    letter: 'C',
    title: 'Diagnostic and Exercise-Test Findings',
    intro: 'These are clinical test findings. Use a reliable record or a sample record; do not guess.',
  },
];

export const SCHEMA_BY_NAME: Record<FeatureName, FeatureSchemaEntry> = Object.fromEntries(
  FEATURE_SCHEMA.map((f) => [f.name, f]),
) as Record<FeatureName, FeatureSchemaEntry>;

export const NUMERIC_FEATURES = FEATURE_SCHEMA.filter((f) => f.kind === 'integer' || f.kind === 'decimal').map(
  (f) => f.name,
);

/** Show a submitted value as users read it: category label, or number with unit. */
export function formatFeatureValue(name: FeatureName, value: number | string): string {
  const entry = SCHEMA_BY_NAME[name];
  const num = typeof value === 'string' ? Number(value) : value;
  if (entry.options) {
    const opt = entry.options.find((o) => o.value === num);
    return opt ? opt.label : String(value);
  }
  if (entry.unit && entry.name !== 'oldpeak') return `${value} ${entry.unit}`;
  return String(value);
}

export function isFeatureName(x: unknown): x is FeatureName {
  return typeof x === 'string' && x in SCHEMA_BY_NAME;
}
