import { useId, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion, useReducedMotion } from 'framer-motion';
import s from './Insights.module.css';
import type { ModelCard, ModelEntry } from '../../types/modelCard';
import { SCHEMA_BY_NAME } from '../../config/featureSchema';

const INK = '#44566b';
const GRID = '#e6eef4';
const CARDIO = '#1D4262';
const CLINICAL = '#327FA0';
const MUTED = '#9db7c9';
const fmt = (n: number, d = 3) => n.toFixed(d);

/* ---------- View toggle: chart or table (text alternative) ---------- */
export function ViewToggle({ view, onChange, label }: { view: 'chart' | 'table'; onChange: (v: 'chart' | 'table') => void; label: string }) {
  return (
    <div className={s.toggle} role="group" aria-label={`${label} view`}>
      {(['chart', 'table'] as const).map((v) => (
        <button key={v} type="button" aria-pressed={view === v} className={view === v ? s.toggleOn : ''} onClick={() => onChange(v)}>
          {v === 'chart' ? 'Chart' : 'Table'}
        </button>
      ))}
    </div>
  );
}

function ChartTip({ active, payload, render }: { active?: boolean; payload?: { payload: unknown }[]; render: (d: never) => React.ReactNode }) {
  if (!active || !payload?.length) return null;
  return <div className={s.tip}>{render(payload[0].payload as never)}</div>;
}

/* ---------- Algorithm comparison ---------- */
export function ComparisonChart({ card }: { card: ModelCard }) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [selected, setSelected] = useState<string>(card.selected_model);
  const data = card.models.map((m) => ({
    ...m,
    label: m.is_baseline ? `${m.name} · baseline` : m.name,
    isSelected: m.name === card.selected_model,
  }));
  const detail: ModelEntry | undefined = card.models.find((m) => m.name === selected);
  const best = [...card.models].sort((a, b) => b.cv_f1_macro_mean - a.cv_f1_macro_mean)[0];

  return (
    <figure className={s.figure}>
      <figcaption className={s.figHead}>
        <div>
          <p className={s.figTitle}>Cross-validation macro F1 by algorithm</p>
          <p className={s.figSub}>Mean over 5 stratified folds; whiskers show ± one standard deviation. Higher is better.</p>
        </div>
        <ViewToggle view={view} onChange={setView} label="Algorithm comparison" />
      </figcaption>

      {view === 'chart' ? (
        <div style={{ width: '100%', height: Math.max(180, data.length * 64 + 50) }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 18, left: 8 }} barCategoryGap={18}>
              <CartesianGrid horizontal={false} stroke={GRID} />
              <XAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tick={{ fill: INK, fontSize: 12 }} axisLine={{ stroke: GRID }} tickLine={false} label={{ value: 'Macro F1 (0–1)', position: 'insideBottom', offset: -10, fill: INK, fontSize: 12 }} />
              <YAxis type="category" dataKey="label" width={190} tick={{ fill: '#101D30', fontSize: 13 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(29,66,98,0.05)' }}
                content={
                  <ChartTip
                    render={(d: (typeof data)[number]) => (
                      <>
                        <strong>{d.name}</strong>
                        <span>
                          Macro F1 {fmt(d.cv_f1_macro_mean)} ± {fmt(d.cv_f1_macro_std)}
                        </span>
                        {d.is_baseline && <span>Baseline</span>}
                        {d.isSelected && <span>Selected model</span>}
                      </>
                    )}
                  />
                }
              />
              <Bar dataKey="cv_f1_macro_mean" radius={[0, 4, 4, 0]} isAnimationActive={false} onClick={(d) => setSelected((d as unknown as ModelEntry).name)} cursor="pointer">
                {data.map((d) => (
                  <Cell key={d.name} fill={d.isSelected ? CARDIO : MUTED} />
                ))}
                <ErrorBar dataKey="cv_f1_macro_std" width={8} strokeWidth={1.5} stroke="#101D30" direction="x" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Cross-validation macro F1 by algorithm</caption>
            <thead>
              <tr>
                <th scope="col">Algorithm</th>
                <th scope="col">Role</th>
                <th scope="col" className={s.num}>CV macro F1 (mean)</th>
                <th scope="col" className={s.num}>Std. dev.</th>
              </tr>
            </thead>
            <tbody>
              {card.models.map((m) => (
                <tr key={m.name}>
                  <th scope="row">{m.name}</th>
                  <td>{[m.is_baseline && 'Baseline', m.name === card.selected_model && 'Selected'].filter(Boolean).join(', ') || '—'}</td>
                  <td className={s.num}>{fmt(m.cv_f1_macro_mean)}</td>
                  <td className={s.num}>{fmt(m.cv_f1_macro_std)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={s.legendRow}>
        <span><i style={{ background: CARDIO }} /> Selected model</span>
        <span><i style={{ background: MUTED }} /> Other algorithms evaluated</span>
      </div>

      <p className={s.interpret}>
        {best.name} has the highest mean cross-validation macro F1 ({fmt(best.cv_f1_macro_mean)}).
        {best.name !== card.selected_model && ` The team selected ${card.selected_model}; see the reason below.`}
      </p>

      <div className={s.modelPicker} role="group" aria-label="Show tuning details for">
        {card.models.map((m) => (
          <button key={m.name} type="button" aria-pressed={selected === m.name} className={selected === m.name ? s.pickOn : ''} onClick={() => setSelected(m.name)}>
            {m.name}
          </button>
        ))}
      </div>
      {detail && <TuningDetail model={detail} />}
    </figure>
  );
}

function renderParams(p?: Record<string, unknown>) {
  if (!p || !Object.keys(p).length) return <span>—</span>;
  return (
    <ul className={s.params}>
      {Object.entries(p).map(([k, v]) => (
        <li key={k}>
          <code>{k}</code> {Array.isArray(v) ? v.map((x) => JSON.stringify(x)).join(', ') : JSON.stringify(v)}
        </li>
      ))}
    </ul>
  );
}

function TuningDetail({ model }: { model: ModelEntry }) {
  return (
    <dl className={s.tuning} aria-live="polite">
      <div>
        <dt>Tuning method</dt>
        <dd>{model.tuning?.method ?? 'Not reported in the model card'}</dd>
      </div>
      <div>
        <dt>Parameters searched</dt>
        <dd>{renderParams(model.tuning?.params_searched)}</dd>
      </div>
      <div>
        <dt>Best parameters</dt>
        <dd>{renderParams(model.tuning?.best_params)}</dd>
      </div>
    </dl>
  );
}

/* ---------- Metric tiles & table ---------- */
export function MetricTile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className={s.tile}>
      <p className={s.tileLabel}>{label}</p>
      <p className={`${s.tileValue} tabular`}>{fmt(value)}</p>
      <div className={s.tileMeter} aria-hidden="true">
        <span style={{ width: `${value * 100}%` }} />
      </div>
      <p className={s.tileNote}>{note}</p>
    </div>
  );
}

export function MetricsTable({ card }: { card: ModelCard }) {
  const t = card.test_metrics;
  const rows = [
    { name: 'Class 0 (no angiographic disease recorded)', m: t.per_class['0'] },
    { name: 'Class 1 (angiographic disease recorded)', m: t.per_class['1'] },
    { name: 'Macro average', m: t.macro },
  ];
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className={s.tableCaption}>Held-out test set, n = {t.n_test}. Per-class and macro-averaged values.</caption>
        <thead>
          <tr>
            <th scope="col">Class</th>
            <th scope="col" className={s.num}>Precision</th>
            <th scope="col" className={s.num}>Recall</th>
            <th scope="col" className={s.num}>F1</th>
            <th scope="col" className={s.num}>Support</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td className={s.num}>{fmt(r.m.precision)}</td>
              <td className={s.num}>{fmt(r.m.recall)}</td>
              <td className={s.num}>{fmt(r.m.f1)}</td>
              <td className={s.num}>{r.m.support ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Confusion matrix ---------- */
const CELLS = [
  { r: 0, c: 0, key: 'TN', name: 'True negatives', text: 'Records with no angiographic disease recorded that the model also classified as class 0.' },
  { r: 0, c: 1, key: 'FP', name: 'False positives', text: 'Records with no angiographic disease recorded that the model classified as class 1.' },
  { r: 1, c: 0, key: 'FN', name: 'False negatives', text: 'Records with angiographic disease recorded that the model classified as class 0. In a screening context these are the more costly errors.' },
  { r: 1, c: 1, key: 'TP', name: 'True positives', text: 'Records with angiographic disease recorded that the model also classified as class 1.' },
];

export function ConfusionMatrix({ card }: { card: ModelCard }) {
  const cm = card.confusion_matrix;
  const total = cm[0][0] + cm[0][1] + cm[1][0] + cm[1][1];
  const max = Math.max(cm[0][0], cm[0][1], cm[1][0], cm[1][1]);
  const [sel, setSel] = useState(2);
  const id = useId();
  const cur = CELLS[sel];
  const val = cm[cur.r][cur.c];
  return (
    <div className={s.cmWrap}>
      <div className={s.cm}>
        <div className={s.cmYLabel} aria-hidden="true">Actual class</div>
        <div className={s.cmXLabel} aria-hidden="true">Predicted class</div>
        <div className={s.cmColHeads} aria-hidden="true">
          <span>0 · no disease recorded</span>
          <span>1 · disease recorded</span>
        </div>
        <div className={s.cmRowHeads} aria-hidden="true">
          <span>0</span>
          <span>1</span>
        </div>
        <div className={s.cmGrid} role="group" aria-label="Confusion matrix, rows are actual class, columns are predicted class">
          {CELLS.map((cell, i) => {
            const v = cm[cell.r][cell.c];
            const correct = cell.r === cell.c;
            const strength = 0.12 + 0.88 * (v / max);
            return (
              <button
                key={cell.key}
                type="button"
                className={`${s.cmCell} ${correct ? s.cmCorrect : s.cmWrong} ${sel === i ? s.cmSel : ''}`}
                style={{ ['--a' as string]: strength.toFixed(2), color: correct && strength < 0.5 ? '#101D30' : undefined }}
                aria-pressed={sel === i}
                aria-describedby={`${id}-detail`}
                aria-label={`${cell.name}: actual ${cell.r}, predicted ${cell.c}, ${v} records`}
                onClick={() => setSel(i)}
                onMouseEnter={() => setSel(i)}
              >
                <span className={`${s.cmValue} tabular`}>{v}</span>
                <span className={s.cmKey}>{cell.key}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div id={`${id}-detail`} className={s.cmDetail} aria-live="polite">
        <p className={s.cmDetailKey}>{cur.key}</p>
        <p className={s.cmDetailName}>{cur.name}</p>
        <p className={s.cmDetailCount}>
          <strong className="tabular">{val}</strong> of {total} test records ({((val / total) * 100).toFixed(1)}%)
        </p>
        <p>{cur.text}</p>
        <p className={s.cmSummary}>
          The model made {cm[1][0]} false negative{cm[1][0] === 1 ? '' : 's'} and {cm[0][1]} false positive
          {cm[0][1] === 1 ? '' : 's'} on the held-out test set.
        </p>
      </div>
    </div>
  );
}

/* ---------- ROC curve ---------- */
export function RocChart({ card }: { card: ModelCard }) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const data = card.roc_curve.fpr.map((f, i) => ({ fpr: f, tpr: card.roc_curve.tpr[i] }));
  return (
    <figure className={s.figure}>
      <figcaption className={s.figHead}>
        <div>
          <p className={s.figTitle}>ROC curve · test set</p>
          <p className={s.figSub}>ROC-AUC = {fmt(card.test_metrics.roc_auc)}. The dashed diagonal is a classifier that guesses at random.</p>
        </div>
        <ViewToggle view={view} onChange={setView} label="ROC curve" />
      </figcaption>
      {view === 'chart' ? (
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 16, bottom: 28, left: 8 }}>
              <CartesianGrid stroke={GRID} />
              <XAxis type="number" dataKey="fpr" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tick={{ fill: INK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} label={{ value: 'False positive rate', position: 'insideBottom', offset: -16, fill: INK, fontSize: 12 }} />
              <YAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tick={{ fill: INK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} label={{ value: 'True positive rate', angle: -90, position: 'insideLeft', offset: 14, fill: INK, fontSize: 12, style: { textAnchor: 'middle' } }} />
              <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke={MUTED} strokeDasharray="5 5" />
              <Tooltip
                cursor={{ stroke: CLINICAL, strokeDasharray: '3 3' }}
                content={<ChartTip render={(d: { fpr: number; tpr: number }) => <span>FPR {fmt(d.fpr)} · TPR {fmt(d.tpr)}</span>} />}
              />
              <Line type="linear" dataKey="tpr" stroke={CARDIO} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={s.tableWrap} style={{ maxHeight: 320 }}>
          <table className={s.table}>
            <caption className="visually-hidden">ROC curve points</caption>
            <thead>
              <tr>
                <th scope="col" className={s.num}>False positive rate</th>
                <th scope="col" className={s.num}>True positive rate</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  <td className={s.num}>{fmt(d.fpr)}</td>
                  <td className={s.num}>{fmt(d.tpr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={s.interpret}>
        The closer the curve bends toward the top-left corner, the better the model separates the two classes across all
        decision thresholds.
      </p>
    </figure>
  );
}

/* ---------- Global feature importance ---------- */
export function FeatureImportance({ card }: { card: ModelCard }) {
  const reduced = useReducedMotion();
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const data = [...card.global_importance]
    .sort((a, b) => b.mean_abs_shap - a.mean_abs_shap)
    .map((g) => ({ ...g, label: SCHEMA_BY_NAME[g.feature].label }));
  const max = data[0]?.mean_abs_shap || 1;
  return (
    <figure className={s.figure}>
      <figcaption className={s.figHead}>
        <div>
          <p className={s.figTitle}>Global feature importance</p>
          <p className={s.figSub}>Mean |SHAP value| over the test set for each of the 13 original inputs, largest first.</p>
        </div>
        <ViewToggle view={view} onChange={setView} label="Feature importance" />
      </figcaption>
      {view === 'chart' ? (
        <ol className={s.importance}>
          {data.map((d, i) => (
            <li key={d.feature} title={`${d.label}: mean |SHAP| ${fmt(d.mean_abs_shap)}`}>
              <span className={s.impLabel}>{d.label}</span>
              <span className={s.impTrack} aria-hidden="true">
                <motion.span
                  className={s.impBar}
                  style={{ width: `${(d.mean_abs_shap / max) * 100}%` }}
                  initial={reduced ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.03, duration: 0.5 }}
                />
              </span>
              <span className={`${s.impValue} tabular`}>{fmt(d.mean_abs_shap)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Global feature importance</caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Feature</th>
                <th scope="col" className={s.num}>Mean |SHAP|</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.feature}>
                  <td>{i + 1}</td>
                  <th scope="row">{d.label}</th>
                  <td className={s.num}>{fmt(d.mean_abs_shap)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={s.interpret}>
        Overall, {data[0]?.label.toLowerCase()} and {data[1]?.label.toLowerCase()} have the largest average influence on
        the model’s output.
      </p>
    </figure>
  );
}
