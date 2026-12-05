import type { AssessmentRecord, FeatureName } from './assessment';

/** One SHAP row returned by POST /predict (briefer C.7). */
export interface ExplanationItem {
  feature: FeatureName;
  value: number;
  /** Signed SHAP value: positive pushes toward class 1, negative toward class 0. */
  contribution: number;
}

export interface PredictionResponse {
  prediction: 0 | 1;
  prediction_label: string;
  /** Model score for class 1 from predict_proba. Not calibrated, never a percentage. */
  probability: number;
  model_name: string;
  explanation: ExplanationItem[];
  /** Only the dev mock server sets this. The real API never does. */
  mock?: boolean;
}

export interface ApiFieldError {
  field: string | null;
  message: string;
}

export type PredictionErrorKind = 'validation' | 'server' | 'network' | 'timeout' | 'malformed' | 'config' | 'aborted';

export interface PredictionError {
  kind: PredictionErrorKind;
  /** User-facing message (never a raw server message or stack trace). */
  message: string;
  /** Field errors for kind = 'validation'. */
  fieldErrors?: ApiFieldError[];
}

export type PredictionResult = { ok: true; data: PredictionResponse } | { ok: false; error: PredictionError };

/** What the Assessment page hands to /results through router state. Never stored. */
export interface ResultsRouteState {
  response: PredictionResponse;
  input: AssessmentRecord;
  sampleId?: number;
}
