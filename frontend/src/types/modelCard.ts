import type { FeatureName } from './assessment';

/**
 * Shape of src/data/model_card.json, exported by the final notebook (briefer C.6).
 * The website never contains a hand-typed metric or range: everything below is read from that file.
 * See MODEL_CARD.md in the frontend folder for an annotated example of each field.
 */
export interface ModelTuning {
  method: string;
  params_searched?: Record<string, unknown>;
  best_params?: Record<string, unknown>;
}

export interface ModelEntry {
  name: string;
  is_baseline: boolean;
  cv_f1_macro_mean: number;
  cv_f1_macro_std: number;
  tuning?: ModelTuning;
}

export interface ClassMetrics {
  precision: number;
  recall: number;
  f1: number;
  support?: number;
}

export interface TestMetrics {
  accuracy: number;
  roc_auc: number;
  n_test: number;
  per_class: { '0': ClassMetrics; '1': ClassMetrics };
  macro: ClassMetrics;
}

export interface ModelCard {
  selected_model: string;
  selection_reason: string;
  models: ModelEntry[];
  validation: { method: string; n_splits?: number; test_size?: number; random_state?: number; description?: string };
  test_metrics: TestMetrics;
  /** [[TN, FP], [FN, TP]]: rows are actual class 0/1, columns predicted class 0/1. */
  confusion_matrix: [[number, number], [number, number]];
  roc_curve: { fpr: number[]; tpr: number[] };
  global_importance: { feature: FeatureName; mean_abs_shap: number }[];
  dataset: {
    name?: string;
    source?: string;
    n_records_raw: number;
    n_records_clean: number;
    n_train?: number;
    n_test?: number;
  };
  preprocessing: { steps: string[]; missing_values: string };
  coverage: Partial<Record<FeatureName, { min: number; max: number }>>;
  samples: { id: number; label: 0 | 1; values: Record<FeatureName, number> }[];
}

export type ModelCardState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'invalid'; problems: string[] }
  | { status: 'ready'; card: ModelCard; isFixture: boolean };
