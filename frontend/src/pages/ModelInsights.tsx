import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import s from '../components/insights/Insights.module.css';
import { useDocumentTitle } from '../hooks/hooks';
import { useModelCard } from '../hooks/ModelCardProvider';
import { heartStore } from '../state/heartStore';
import { TextReveal, ScrollReveal } from '../components/motion/Motion';
import { AwaitingData } from '../components/ui/AwaitingData';
import { ButtonLink } from '../components/ui/Button';
import { ComparisonChart, ConfusionMatrix, FeatureImportance, MetricTile, MetricsTable, RocChart } from '../components/insights/Charts';

function Section({ id, eyebrow, title, lede, children, white }: { id: string; eyebrow: string; title: string; lede?: string; children: React.ReactNode; white?: boolean }) {
  return (
    <section id={id} className={`${white ? 'light-white' : 'light'} ${s.section}`} aria-labelledby={`${id}-title`}>
      <div className="container-wide">
        <ScrollReveal>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`} className="section-title">
            {title}
          </h2>
          {lede && <p className="section-lede">{lede}</p>}
        </ScrollReveal>
        <ScrollReveal delay={0.08} className={s.sectionBody}>
          {children}
        </ScrollReveal>
      </div>
    </section>
  );
}

export default function ModelInsights() {
  useDocumentTitle('Model Insights');
  const reduced = useReducedMotion();
  const card = useModelCard();
  const hero = useRef<HTMLElement>(null);

  useEffect(() => {
    heartStore.resetNodes();
    heartStore.preset('insights');
    const onScroll = () => {
      const r = hero.current?.getBoundingClientRect();
      if (!r) return;
      const past = r.bottom < window.innerHeight * 0.3;
      if (past && heartStore.target.opacity !== 0) heartStore.preset('hidden');
      if (!past && heartStore.target.opacity === 0) heartStore.preset('insights');
      if (!past) heartStore.set({ scrollRotation: window.scrollY * 0.0015 });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tm = card?.test_metrics;

  return (
    <>
      {/* ---------- 1. Model overview ---------- */}
      <section ref={hero} className={`${s.hero} dark`} aria-labelledby="mi-title">
        <div className="tech-grid" />
        <div className="container-wide">
          <div className={s.heroCopy}>
            <p className="eyebrow">Model Insights</p>
            <TextReveal as="h1" text="Explore the Intelligence Behind the Model." className={s.heroTitle} immediate delay={0.1} />
            <motion.p className={s.heroLede} initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }}>
              How the model was built, compared and evaluated, using the team’s real experimental results exported by the
              final notebook.
            </motion.p>
          </div>
          <motion.dl className={s.facts} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.7 }}>
            <div>
              <dt>Dataset</dt>
              <dd>UCI Heart Disease · Cleveland</dd>
            </div>
            <div>
              <dt>Task</dt>
              <dd>Binary classification of the num label (0 vs 1–4)</dd>
            </div>
            <div>
              <dt>Algorithms evaluated</dt>
              <dd>{card ? `${card.models.length}, including a ${card.models.find((m) => m.is_baseline)?.name ?? 'baseline'} baseline` : 'From model_card.json'}</dd>
            </div>
            <div>
              <dt>Selected model</dt>
              <dd>{card ? card.selected_model : 'From model_card.json'}</dd>
            </div>
          </motion.dl>
          {card && tm ? (
            <motion.div className={s.strip} initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.7 }}>
              <div>
                <span>Test accuracy</span>
                <strong className="tabular">{tm.accuracy.toFixed(3)}</strong>
              </div>
              <div>
                <span>Macro F1</span>
                <strong className="tabular">{tm.macro.f1.toFixed(3)}</strong>
              </div>
              <div>
                <span>ROC-AUC</span>
                <strong className="tabular">{tm.roc_auc.toFixed(3)}</strong>
              </div>
              <div>
                <span>Test records</span>
                <strong className="tabular">{tm.n_test}</strong>
              </div>
            </motion.div>
          ) : (
            <div className={s.strip} style={{ display: 'block' }}>
              <AwaitingData what="Test-set results" dark />
            </div>
          )}
        </div>
      </section>

      {/* ---------- 2. Algorithm comparison ---------- */}
      <Section
        id="comparison"
        eyebrow="Algorithm comparison"
        title="Several algorithms, one fair comparison."
        lede="Every algorithm was tuned and scored with the same stratified 5-fold cross-validation on the training set. Logistic Regression is the baseline they are compared against."
      >
        {card ? (
          <div className={s.card}>
            <ComparisonChart card={card} />
            <div className={s.reason}>
              <p className={s.reasonLabel}>Why {card.selected_model} was selected</p>
              <p>{card.selection_reason}</p>
            </div>
          </div>
        ) : (
          <AwaitingData what="The algorithm comparison" />
        )}
      </Section>

      {/* ---------- 3. Performance metrics ---------- */}
      <Section
        id="metrics"
        white
        eyebrow="Performance metrics"
        title="Measured once, on records the model never saw."
        lede="All values below come from a single evaluation on the held-out test set. Each label states whether it is per class or a macro average."
      >
        {card && tm ? (
          <>
            <div className={s.tiles}>
              <MetricTile label="Accuracy" value={tm.accuracy} note="Share of test records classified correctly." />
              <MetricTile label="Precision · macro" value={tm.macro.precision} note="Average over both classes of how often a predicted class was right." />
              <MetricTile label="Recall · macro" value={tm.macro.recall} note="Average over both classes of how many records of a class were found." />
              <MetricTile label="F1 · macro" value={tm.macro.f1} note="Balance of precision and recall, averaged over both classes." />
              <MetricTile label="ROC-AUC" value={tm.roc_auc} note="How well the score separates the classes across all thresholds." />
            </div>
            <MetricsTable card={card} />
          </>
        ) : (
          <AwaitingData what="Test-set metrics" />
        )}
      </Section>

      {/* ---------- 4. Confusion matrix & ROC ---------- */}
      <Section
        id="errors"
        eyebrow="Confusion matrix"
        title="Where the model is right, and where it is not."
        lede="Select a cell to see what it counts. Rows are the label recorded in the dataset; columns are the model’s classification."
      >
        {card ? (
          <div className={s.twoCol}>
            <div className={s.card}>
              <ConfusionMatrix card={card} />
            </div>
            <div className={s.card}>
              <RocChart card={card} />
            </div>
          </div>
        ) : (
          <AwaitingData what="The confusion matrix and ROC curve" />
        )}
      </Section>

      {/* ---------- 5. Feature importance ---------- */}
      <Section
        id="importance"
        white
        eyebrow="Feature importance"
        title="What matters most to the model overall."
        lede="Global importance describes the model’s behaviour across the whole test set. It is not an explanation of any single assessment; each result on the Results page has its own explanation."
      >
        {card ? (
          <div className={s.card}>
            <FeatureImportance card={card} />
          </div>
        ) : (
          <AwaitingData what="Global feature importance" />
        )}
      </Section>

      {/* ---------- 6. Methodology ---------- */}
      <Section id="methodology" eyebrow="Methodology" title="How the model was trained and chosen.">
        <ol className={s.method}>
          <li>
            <span className={s.methodNum}>01</span>
            <div>
              <h3>Preprocessing</h3>
              {card ? (
                <ol className={s.stepsList}>
                  {card.preprocessing.steps.map((st) => (
                    <li key={st}>{st}</li>
                  ))}
                </ol>
              ) : (
                <p>
                  A single saved scikit-learn pipeline handles missing values, encodes categorical features as categories,
                  and scales numeric features. It is fitted on training data only and reused unchanged for every prediction.
                </p>
              )}
            </div>
          </li>
          <li>
            <span className={s.methodNum}>02</span>
            <div>
              <h3>Missing values</h3>
              <p>{card ? card.preprocessing.missing_values : 'The original file has missing values, notably in ca and thal. How they were handled is reported by the notebook in model_card.json.'}</p>
            </div>
          </li>
          <li>
            <span className={s.methodNum}>03</span>
            <div>
              <h3>Training and validation</h3>
              <p>
                {card?.validation.method ??
                  'Stratified 5-fold cross-validation on the training set, then a single evaluation on the held-out test set.'}
                {card?.dataset.n_train !== undefined && card?.dataset.n_test !== undefined &&
                  ` Training set: ${card.dataset.n_train} records; test set: ${card.dataset.n_test} records.`}
              </p>
            </div>
          </li>
          <li>
            <span className={s.methodNum}>04</span>
            <div>
              <h3>Hyperparameter tuning</h3>
              <p>
                Each algorithm’s settings were tuned inside cross-validation, so the test set was never used to make a
                choice. Select an algorithm in the comparison above to see what was searched and what was chosen.
              </p>
            </div>
          </li>
          <li>
            <span className={s.methodNum}>05</span>
            <div>
              <h3>Model selection</h3>
              <p>{card ? `${card.selected_model}. ${card.selection_reason}` : 'The final model is chosen on validation results, then evaluated once on the test set.'}</p>
            </div>
          </li>
        </ol>
        <div className={s.methodLinks}>
          <ButtonLink to="/assessment" variant="primary" arrow>
            Try the model
          </ButtonLink>
          <Link className="text-link" to="/about#dataset">
            Dataset and preprocessing details
          </Link>
        </div>
      </Section>
    </>
  );
}
