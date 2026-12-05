import { FEATURE_NAMES } from '../types/assessment';
import type { ModelCard, ModelCardState } from '../types/modelCard';
import { SCHEMA_BY_NAME, isFeatureName } from '../config/featureSchema';

/**
 * Loads src/data/model_card.json if the notebook has exported it.
 * - If the file is absent, the pages show an honest "awaiting model card" state.
 * - In development only, VITE_USE_DEV_FIXTURES=true loads a clearly labelled placeholder
 *   so layouts can be checked. That branch is removed from production builds.
 */
const realCard = import.meta.glob('../data/model_card.json', { import: 'default' });

export async function loadModelCard(): Promise<ModelCardState> {
  const loader = Object.values(realCard)[0];
  if (loader) {
    try {
      const json = await loader();
      return validate(json, false);
    } catch {
      return { status: 'invalid', problems: ['model_card.json could not be read as JSON.'] };
    }
  }
  if (import.meta.env.DEV && import.meta.env.VITE_USE_DEV_FIXTURES === 'true') {
    const fixture = import.meta.glob('../../dev/fixtures/model_card.placeholder.json', { import: 'default' });
    const load = Object.values(fixture)[0];
    if (load) return validate(await load(), true);
  }
  return { status: 'missing' };
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function validate(json: unknown, isFixture: boolean): ModelCardState {
  const p: string[] = [];
  if (!isObj(json)) return { status: 'invalid', problems: ['The file is not a JSON object.'] };
  const c = json as Record<string, unknown>;

  if (typeof c.selected_model !== 'string') p.push('selected_model must be a string.');
  if (typeof c.selection_reason !== 'string') p.push('selection_reason must be a string.');

  if (!Array.isArray(c.models) || c.models.length === 0) p.push('models[] must list the algorithms evaluated.');
  else
    c.models.forEach((m, i) => {
      if (!isObj(m) || typeof m.name !== 'string' || typeof m.is_baseline !== 'boolean')
        p.push(`models[${i}] needs name and is_baseline.`);
      else if (!isNum(m.cv_f1_macro_mean) || !isNum(m.cv_f1_macro_std))
        p.push(`models[${i}] needs cv_f1_macro_mean and cv_f1_macro_std.`);
    });

  if (!isObj(c.validation) || typeof c.validation.method !== 'string') p.push('validation.method is required.');

  const tm = c.test_metrics;
  if (!isObj(tm)) p.push('test_metrics is required.');
  else {
    if (!isNum(tm.accuracy)) p.push('test_metrics.accuracy is required.');
    if (!isNum(tm.roc_auc)) p.push('test_metrics.roc_auc is required.');
    if (!isNum(tm.n_test)) p.push('test_metrics.n_test is required.');
    const okClass = (x: unknown) => isObj(x) && isNum(x.precision) && isNum(x.recall) && isNum(x.f1);
    if (!isObj(tm.per_class) || !okClass(tm.per_class['0']) || !okClass(tm.per_class['1']))
      p.push('test_metrics.per_class["0"] and ["1"] need precision, recall, f1.');
    if (!okClass(tm.macro)) p.push('test_metrics.macro needs precision, recall, f1.');
  }

  const cm = c.confusion_matrix;
  if (!Array.isArray(cm) || cm.length !== 2 || !cm.every((r) => Array.isArray(r) && r.length === 2 && r.every(isNum)))
    p.push('confusion_matrix must be [[TN, FP], [FN, TP]].');

  const roc = c.roc_curve;
  if (
    !isObj(roc) ||
    !Array.isArray(roc.fpr) ||
    !Array.isArray(roc.tpr) ||
    roc.fpr.length !== roc.tpr.length ||
    roc.fpr.length < 2
  )
    p.push('roc_curve needs fpr[] and tpr[] of equal length.');

  if (!Array.isArray(c.global_importance) || c.global_importance.length === 0)
    p.push('global_importance[] is required.');
  else if (!c.global_importance.every((g) => isObj(g) && isFeatureName(g.feature) && isNum(g.mean_abs_shap)))
    p.push('global_importance[] items need a feature name from the 13 inputs and mean_abs_shap.');

  if (!isObj(c.dataset) || !isNum(c.dataset.n_records_raw) || !isNum(c.dataset.n_records_clean))
    p.push('dataset.n_records_raw and dataset.n_records_clean are required.');

  if (!isObj(c.preprocessing) || !Array.isArray(c.preprocessing.steps) || typeof c.preprocessing.missing_values !== 'string')
    p.push('preprocessing.steps[] and preprocessing.missing_values are required.');

  if (!isObj(c.coverage)) p.push('coverage is required (min/max per numeric feature).');

  if (!Array.isArray(c.samples) || c.samples.length === 0) p.push('samples[] (three test-set records) is required.');
  else
    c.samples.forEach((s, i) => {
      if (!isObj(s) || !isNum(s.id) || !isObj(s.values)) {
        p.push(`samples[${i}] needs id and values.`);
        return;
      }
      for (const f of FEATURE_NAMES) {
        const v = (s.values as Record<string, unknown>)[f];
        if (!isNum(v)) p.push(`samples[${i}].values.${f} is missing.`);
        else {
          const opts = SCHEMA_BY_NAME[f].options;
          if (opts && !opts.some((o) => o.value === v))
            p.push(`samples[${i}].values.${f} = ${v} is not an allowed code.`);
        }
      }
    });

  if (p.length) return { status: 'invalid', problems: p };
  return { status: 'ready', card: json as unknown as ModelCard, isFixture };
}
