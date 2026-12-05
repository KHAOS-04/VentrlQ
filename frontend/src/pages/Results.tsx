import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import s from '../components/results/Results.module.css';
import { useDocumentTitle } from '../hooks/hooks';
import { heartStore } from '../state/heartStore';
import { devMockState } from '../state/devMock';
import { CLASS_WORDING, LIMITATIONS_STATEMENT } from '../config/content';
import { FEATURE_NAMES, type FeatureName } from '../types/assessment';
import type { ResultsRouteState } from '../types/prediction';
import { parsePredictionResponse } from '../services/predictionService';
import { ProbabilityBar, RecordView, SHAPExplanation } from '../components/results/ResultParts';
import { ButtonLink } from '../components/ui/Button';
import { DisclaimerNote } from '../components/ui/DisclaimerNote';
import { Alert } from '../components/ui/Alert';
import { ScrollReveal } from '../components/motion/Motion';

function readState(state: unknown): ResultsRouteState | null {
  if (!state || typeof state !== 'object') return null;
  const st = state as Partial<ResultsRouteState>;
  const response = parsePredictionResponse(st.response);
  if (!response || !st.input) return null;
  return { response, input: st.input, sampleId: st.sampleId };
}

export default function Results() {
  const location = useLocation();
  const data = readState(location.state);
  useDocumentTitle(data ? `${data.response.prediction_label} · Results` : 'Results');

  if (!data) return <NoResult />;
  return <ResultView data={data} />;
}

function NoResult() {
  useEffect(() => {
    heartStore.resetNodes();
    heartStore.preset('closing', { opacity: 0.45 });
  }, []);
  return (
    <section className={`${s.empty} dark`} aria-labelledby="empty-title">
      <div className="tech-grid" />
      <div className="container">
        <p className="eyebrow">Results</p>
        <h1 id="empty-title" className={s.emptyTitle}>
          No result to display. Start a new assessment.
        </h1>
        <p className={s.emptyText}>
          Results are never saved, so they disappear when the page is refreshed or opened directly.
        </p>
        <ButtonLink to="/assessment" variant="primaryDark" arrow magnetic>
          Start a new assessment
        </ButtonLink>
      </div>
    </section>
  );
}

function ResultView({ data }: { data: ResultsRouteState }) {
  const reduced = useReducedMotion();
  const { response, input, sampleId } = data;
  const wording = CLASS_WORDING[response.prediction];
  const headline = useRef<HTMLHeadingElement>(null);
  const [active, setActive] = useState<FeatureName | null>(null);
  const hero = useRef<HTMLElement>(null);

  // Focus moves to the result headline on arrival (E.1).
  useEffect(() => {
    headline.current?.focus({ preventScroll: true });
    if (response.mock) devMockState.set(true);
  }, [response.mock]);

  // The heart becomes the interpretation: the explained features light up by direction.
  useEffect(() => {
    const max = Math.max(...response.explanation.map((e) => Math.abs(e.contribution)), 1e-9);
    const sign = new Float32Array(13);
    const weight = new Float32Array(13);
    const act = new Float32Array(13).fill(0.15);
    response.explanation.forEach((e) => {
      const i = FEATURE_NAMES.indexOf(e.feature);
      sign[i] = Math.sign(e.contribution);
      weight[i] = Math.abs(e.contribution) / max;
      act[i] = 1;
    });
    heartStore.setNodes(act, sign, weight);
    heartStore.preset('results');
    const onScroll = () => {
      const r = hero.current?.getBoundingClientRect();
      if (!r) return;
      const past = r.bottom < window.innerHeight * 0.3;
      if (past && heartStore.target.opacity !== 0) heartStore.preset('hidden');
      if (!past && heartStore.target.opacity === 0) heartStore.preset('results');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      heartStore.resetNodes();
    };
  }, [response]);

  // Highlight the matching node on the heart while a feature is inspected.
  useEffect(() => {
    if (!active) return;
    const i = FEATURE_NAMES.indexOf(active);
    const prev = heartStore.nodeWeight[i];
    const w = Float32Array.from(heartStore.nodeWeight);
    w[i] = 1.6;
    heartStore.setNodes(undefined, undefined, w);
    return () => {
      const back = Float32Array.from(heartStore.nodeWeight);
      back[i] = prev;
      heartStore.setNodes(undefined, undefined, back);
    };
  }, [active]);

  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <>
      {/* ---------- 1. Result reveal ---------- */}
      <section ref={hero} className={`${s.hero} dark`} aria-labelledby="result-headline">
        <div className="tech-grid" />
        <div className="container-wide">
          <div className={s.heroCopy}>
            <motion.p className="eyebrow" {...rise(0)}>
              Model classification
            </motion.p>
            {response.mock && (
              <motion.div {...rise(0.05)} className={s.mockNote} role="note">
                Development mock response. This was not produced by the trained model.
              </motion.div>
            )}
            <motion.h1 id="result-headline" ref={headline} tabIndex={-1} className={s.headline} {...rise(0.1)}>
              {wording.headline}
            </motion.h1>
            <motion.p className={s.interpretation} {...rise(0.25)}>
              {wording.interpretation}
            </motion.p>
            <motion.div {...rise(0.4)}>
              <ProbabilityBar score={response.probability} />
            </motion.div>
            <motion.dl className={s.meta} {...rise(0.55)}>
              <div>
                <dt>Model</dt>
                <dd>{response.model_name}</dd>
              </div>
              <div>
                <dt>Record</dt>
                <dd>{sampleId !== undefined ? `Based on sample record ${sampleId} from the dataset test set` : 'Values entered in the form'}</dd>
              </div>
            </motion.dl>
          </div>
        </div>
      </section>

      {/* ---------- 2 & 3. Understanding the prediction ---------- */}
      <section className={`light ${s.explain}`} aria-labelledby="explain-title">
        <div className="container-wide">
          <ScrollReveal>
            <p className="eyebrow">Understanding the prediction</p>
            <h2 id="explain-title" className="section-title">
              What influenced this prediction
            </h2>
            <p className="section-lede">
              The {response.explanation.length === 5 ? 'five' : response.explanation.length} inputs with the largest SHAP
              contribution for this record, in order. Select a row to read what it means.
            </p>
          </ScrollReveal>
          <div className={s.explainGrid}>
            <ScrollReveal>
              <SHAPExplanation items={response.explanation} active={active} onActive={setActive} />
              <p className={s.localNote}>
                This shows what influenced this prediction. For what matters most to the model overall, see{' '}
                <Link className="text-link" to="/model-insights#importance">
                  Model Insights
                </Link>
                .
              </p>
            </ScrollReveal>
            <ScrollReveal delay={0.1}>
              <div className={s.recordCard}>
                <h3 className={s.recordTitle}>The submitted record</h3>
                <p className={s.recordIntro}>
                  All 13 values sent to the model. The explained inputs are marked with their rank and direction; hover one
                  to trace it in the explanation and on the heart.
                </p>
                <RecordView input={input} items={response.explanation} active={active} onActive={setActive} />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ---------- 4. Limitations and context ---------- */}
      <section className={`light-white ${s.limits}`} aria-labelledby="limits-title">
        <div className="container-wide">
          <div className={s.limitsGrid}>
            <ScrollReveal>
              <p className="eyebrow">Limitations and context</p>
              <h2 id="limits-title" className="section-title">
                A classification, not a diagnosis.
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1}>
              <div className={s.limitsBody}>
                <p>
                  This output is a machine-learning classification. It reflects patterns the model learned from labelled
                  dataset records during training, and the model score is not calibrated as a personal probability.
                </p>
                <Alert tone="info" title="Limitations">
                  {LIMITATIONS_STATEMENT}
                </Alert>
                <DisclaimerNote />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ---------- 5. Next action ---------- */}
      <section className={`${s.next} dark`} aria-label="Next steps">
        <div className={`container ${s.nextInner}`}>
          <h2 className={s.nextTitle}>Explore another record, or see how the model was evaluated.</h2>
          <div className={s.nextRow}>
            <ButtonLink to="/assessment" variant="primaryDark" arrow magnetic>
              Assess Another Record
            </ButtonLink>
            <ButtonLink to="/model-insights" variant="secondaryDark">
              How was this model evaluated?
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
