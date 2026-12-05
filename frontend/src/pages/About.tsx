import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import s from '../components/about/About.module.css';
import { useDocumentTitle } from '../hooks/hooks';
import { useModelCard } from '../hooks/ModelCardProvider';
import { useScrollDirector } from '../hooks/useScrollDirector';
import { heartStore } from '../state/heartStore';
import { FEATURE_SCHEMA, SECTIONS } from '../config/featureSchema';
import { COURSE, DATASET_CITATION, DATASET_URL, SECTION, TAGLINE, TEAM } from '../config/content';
import { TextReveal, ScrollReveal } from '../components/motion/Motion';
import { Accordion, AccordionItem } from '../components/ui/Accordion';
import { DisclaimerNote } from '../components/ui/DisclaimerNote';
import { LogoMark, Wordmark } from '../components/ui/Logo';
import type { FeatureName } from '../types/assessment';

const TOC = [
  { id: 'dataset', label: 'The dataset' },
  { id: 'features', label: 'The 13 features' },
  { id: 'how-it-works', label: 'How the model works' },
  { id: 'limitations', label: 'Limitations and ethics' },
  { id: 'disclaimer', label: 'Disclaimer' },
];

/* Roving-tabindex keyboard support shared by the two tab lists on this page. */
function useRovingTabs<T>(items: T[], index: number, setIndex: (i: number) => void, orientation: 'horizontal' | 'vertical') {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    const next = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    const prev = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    let i = index;
    if (e.key === next) i = (index + 1) % items.length;
    else if (e.key === prev) i = (index - 1 + items.length) % items.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = items.length - 1;
    else return;
    e.preventDefault();
    setIndex(i);
    refs.current[i]?.focus();
  };
  return { refs, onKeyDown };
}

function FeatureExplorer() {
  const reduced = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const { refs, onKeyDown } = useRovingTabs(FEATURE_SCHEMA, idx, setIdx, 'vertical');
  const f = FEATURE_SCHEMA[idx];
  const section = SECTIONS.find((x) => x.id === f.section)!;
  return (
    <div className={s.explorer}>
      <div className={s.featureTabs} role="tablist" aria-label="The 13 input features" aria-orientation="vertical" onKeyDown={onKeyDown}>
        {SECTIONS.map((sec) => (
          <div key={sec.id} className={s.featureGroup} role="presentation">
            <p className={s.featureGroupLabel} aria-hidden="true">
              {sec.letter}. {sec.title}
            </p>
            {FEATURE_SCHEMA.map((ft, i) =>
              ft.section !== sec.id ? null : (
                <button
                  key={ft.name}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  role="tab"
                  id={`ftab-${ft.name}`}
                  aria-selected={i === idx}
                  aria-controls="feature-panel"
                  tabIndex={i === idx ? 0 : -1}
                  className={`${s.featureTab} ${i === idx ? s.featureTabOn : ''}`}
                  onClick={() => setIdx(i)}
                >
                  <code>{ft.name}</code>
                  <span>{ft.label}</span>
                </button>
              ),
            )}
          </div>
        ))}
      </div>
      <div id="feature-panel" role="tabpanel" aria-labelledby={`ftab-${f.name}`} className={s.featurePanel} tabIndex={0}>
        <AnimatePresence mode="wait">
          <motion.div
            key={f.name}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <p className={s.panelSection}>
              Section {section.letter} · {section.title}
            </p>
            <h3 className={s.panelTitle}>{f.label}</h3>
            <p className={s.panelApi}>
              API field <code>{f.name}</code>
            </p>
            <p className={s.panelDesc}>{f.description}</p>
            <dl className={s.panelFacts}>
              <div>
                <dt>Type</dt>
                <dd>{f.kind === 'integer' ? 'Whole number' : f.kind === 'decimal' ? 'Decimal (0.1 steps)' : f.kind === 'binary' ? 'Yes / No' : 'Category'}</dd>
              </div>
              <div>
                <dt>{f.options ? 'Categories' : 'Unit'}</dt>
                <dd>{f.options ? `${f.options.length} codes` : f.unit === 'relative to rest' ? 'Depression relative to rest' : f.unit}</dd>
              </div>
            </dl>
            {f.options && (
              <table className={s.codes}>
                <caption className="visually-hidden">Codes for {f.label}</caption>
                <thead>
                  <tr>
                    <th scope="col">Shown as</th>
                    <th scope="col">Code sent</th>
                  </tr>
                </thead>
                <tbody>
                  {f.options.map((o) => (
                    <tr key={o.value}>
                      <td>{o.label}</td>
                      <td className="tabular">{o.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className={s.panelHelp}>{f.help}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

const WORKFLOW = [
  { title: 'Dataset', text: 'The Cleveland subset of the UCI Heart Disease dataset: 303 records, 13 predictors, and the num label.' },
  { title: 'Preprocessing', text: 'Missing values are handled, categories are encoded as categories, and numbers are scaled, all inside one saved pipeline fitted on training data only.' },
  { title: 'Training', text: 'Several algorithms, including a Logistic Regression baseline, are tuned with stratified 5-fold cross-validation on the training set.' },
  { title: 'Evaluation', text: 'The selected model is evaluated once on the held-out test set: accuracy, precision, recall, F1, the confusion matrix and ROC-AUC.' },
  { title: 'Prediction', text: 'The website sends your 13 values to the API, which applies the same saved pipeline and model and returns a class and a class-1 score.' },
  { title: 'Interpretation', text: 'SHAP values show which inputs pushed this prediction toward each class. Global importance shows what matters to the model overall.' },
];

function Workflow({ steps }: { steps: string[] | null }) {
  const reduced = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const { refs, onKeyDown } = useRovingTabs(WORKFLOW, idx, setIdx, 'horizontal');
  const w = WORKFLOW[idx];
  return (
    <div className={s.workflow}>
      <div className={s.flowTabs} role="tablist" aria-label="Machine-learning workflow" onKeyDown={onKeyDown}>
        {WORKFLOW.map((st, i) => (
          <button
            key={st.title}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            id={`flow-${i}`}
            aria-selected={i === idx}
            aria-controls="flow-panel"
            tabIndex={i === idx ? 0 : -1}
            className={`${s.flowTab} ${i === idx ? s.flowTabOn : ''} ${i < idx ? s.flowTabDone : ''}`}
            onClick={() => setIdx(i)}
          >
            <span className={s.flowNum}>0{i + 1}</span>
            <span className={s.flowTitle}>{st.title}</span>
          </button>
        ))}
        <span className={s.flowLine} aria-hidden="true">
          <motion.span animate={{ scaleX: idx / (WORKFLOW.length - 1) }} transition={{ duration: reduced ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }} />
        </span>
      </div>
      <div id="flow-panel" role="tabpanel" aria-labelledby={`flow-${idx}`} className={s.flowPanel} tabIndex={0}>
        <AnimatePresence mode="wait">
          <motion.div key={idx} initial={reduced ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: -12 }} transition={{ duration: 0.25 }}>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
            {w.title === 'Preprocessing' && steps && (
              <ol className={s.flowSteps}>
                {steps.map((st) => (
                  <li key={st}>{st}</li>
                ))}
              </ol>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function About() {
  useDocumentTitle('About VentrIQ');
  const reduced = useReducedMotion();
  const card = useModelCard();
  const hero = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const closing = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [activeToc, setActiveToc] = useState<string>('dataset');

  useEffect(() => {
    heartStore.resetNodes();
    heartStore.preset('about');
  }, []);

  useScrollDirector([
    { ref: hero, onProgress: (p) => heartStore.preset('about', { scrollRotation: p * 0.8 }) },
    { ref: body, onProgress: () => heartStore.preset('hidden') },
    { ref: closing, onProgress: (p) => heartStore.preset('closing', { scrollRotation: 1 + p * 0.6 }) },
  ]);

  // Track the active in-page section for the sticky contents list.
  useEffect(() => {
    const els = TOC.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActiveToc(e.target.id));
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(DATASET_CITATION);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {/* ---------- 1. Project identity ---------- */}
      <section ref={hero} className={`${s.hero} dark`} aria-labelledby="about-title">
        <div className="tech-grid" />
        <div className="container-wide">
          <div className={s.heroCopy}>
            <p className="eyebrow">About VentrIQ · About the Model</p>
            <TextReveal as="h1" text="Built on Data. Guided by Science." className={s.heroTitle} immediate delay={0.1} />
            <motion.div initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }}>
              <p className={s.heroLede}>
                <strong>VentrIQ</strong> blends <em>Ventricle</em>, the heart’s pumping chambers that stand for the
                cardiovascular system, with <em>IQ</em>, for intelligence and analysis.
              </p>
              <p className={s.heroText}>
                Cardiovascular data and machine-learning outputs are both hard for non-specialists to read. VentrIQ shows
                how a supervised classifier learns patterns from labelled cardiovascular records, and how its output can be
                communicated responsibly: clearly, with an explanation, and with its limits stated.
              </p>
            </motion.div>
          </div>
          <motion.ol className={s.objectives} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.7 }} aria-label="What the website does">
            <li>Collects the 13 predictor values through a validated form, or loads one of three labelled sample records.</li>
            <li>Sends the record to the VentrIQ API, which applies the saved preprocessing pipeline and the trained model.</li>
            <li>Shows the predicted class in plain language, the model score for class 1, and the five most influential inputs.</li>
            <li>Documents the model: algorithms compared, evaluation results, feature importance, dataset and limitations.</li>
          </motion.ol>
          <p className={s.course}>
            {COURSE} · {SECTION} · {TEAM.join(', ')}
          </p>
        </div>
      </section>

      <div ref={body} className={`light ${s.body}`}>
        <div className={`container-wide ${s.bodyGrid}`}>
          <nav className={s.toc} aria-label="On this page">
            <p className={s.tocLabel}>On this page</p>
            <ul>
              {TOC.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className={activeToc === t.id ? s.tocOn : ''} aria-current={activeToc === t.id ? 'location' : undefined}>
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={s.content}>
            {/* ---------- 2. Dataset ---------- */}
            <section id="dataset" className={s.block} aria-labelledby="dataset-title">
              <ScrollReveal>
                <p className="eyebrow">The dataset</p>
                <h2 id="dataset-title" className="section-title">
                  UCI Heart Disease, Cleveland subset.
                </h2>
                <p className="section-lede">
                  Published in the UCI Machine Learning Repository (dataset id 45), the Cleveland subset is the most widely
                  used part of this dataset for teaching and research in classification.
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.05}>
                <dl className={s.facts}>
                  <div>
                    <dt>Source</dt>
                    <dd>UCI Machine Learning Repository</dd>
                  </div>
                  <div>
                    <dt>Size</dt>
                    <dd>303 records · 13 predictors</dd>
                  </div>
                  <div>
                    <dt>Records after cleaning</dt>
                    <dd>{card ? card.dataset.n_records_clean : 'Reported by the notebook (model_card.json)'}</dd>
                  </div>
                  <div>
                    <dt>License</dt>
                    <dd>CC BY 4.0</dd>
                  </div>
                  <div>
                    <dt>Target</dt>
                    <dd>
                      <code>num</code>, angiographic disease status
                    </dd>
                  </div>
                  <div>
                    <dt>Missing values</dt>
                    <dd>Present in the original file, notably in ca and thal</dd>
                  </div>
                </dl>
              </ScrollReveal>

              <ScrollReveal>
                <h3 className={s.h3}>Target and binary mapping</h3>
                <p className={s.p}>
                  <code>num</code> records angiographic findings: 0 means less than 50% diameter narrowing in any major
                  vessel; 1 to 4 mean disease is present. VentrIQ maps it to two classes. This is a dataset-label
                  transformation, not a severity score, and it does not predict future heart attacks or cardiac events.
                </p>
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <caption className="visually-hidden">Binary target mapping</caption>
                    <thead>
                      <tr>
                        <th scope="col">Model class</th>
                        <th scope="col">Original num</th>
                        <th scope="col">Meaning shown to users</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>0</td>
                        <td>0</td>
                        <td>No angiographic heart disease recorded in the dataset</td>
                      </tr>
                      <tr>
                        <td>1</td>
                        <td>1, 2, 3 or 4</td>
                        <td>Angiographic heart disease recorded in the dataset</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </ScrollReveal>

              <ScrollReveal>
                <figure className={s.citation}>
                  <figcaption>Dataset citation (APA 7th)</figcaption>
                  <blockquote>{DATASET_CITATION}</blockquote>
                  <div className={s.citeActions}>
                    <button type="button" className={s.copy} onClick={copyCitation}>
                      {copied ? 'Copied' : 'Copy citation'}
                    </button>
                    <span role="status" className="visually-hidden">
                      {copied ? 'Citation copied to clipboard' : ''}
                    </span>
                    <a className="text-link" href={DATASET_URL} target="_blank" rel="noreferrer" aria-label="UCI Heart Disease dataset page (opens in a new tab)">
                      Dataset page ↗
                    </a>
                  </div>
                </figure>
              </ScrollReveal>
            </section>

            {/* ---------- 3. Features ---------- */}
            <section id="features" className={s.block} aria-labelledby="features-title">
              <ScrollReveal>
                <p className="eyebrow">Understanding the 13 features</p>
                <h2 id="features-title" className="section-title">
                  Every input, in plain language.
                </h2>
                <p className="section-lede">
                  Select a feature to see what it means, its unit or categories, and the exact code the form sends. Use the
                  arrow keys to move between features.
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.05}>
                <FeatureExplorer />
              </ScrollReveal>
              <Accordion>
                <AccordionItem title="Show all 13 features as a table">
                  <div className={s.tableWrap}>
                    <table className={s.table}>
                      <caption className="visually-hidden">All 13 input features</caption>
                      <thead>
                        <tr>
                          <th scope="col">Feature</th>
                          <th scope="col">Label</th>
                          <th scope="col">Unit or categories</th>
                        </tr>
                      </thead>
                      <tbody>
                        {FEATURE_SCHEMA.map((f) => (
                          <tr key={f.name}>
                            <td>
                              <code>{f.name as FeatureName}</code>
                            </td>
                            <td>{f.label}</td>
                            <td>{f.options ? f.options.map((o) => `${o.label} = ${o.value}`).join(' · ') : f.unit === 'relative to rest' ? 'Depression relative to rest' : f.unit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </AccordionItem>
              </Accordion>
            </section>

            {/* ---------- 4. How the model works ---------- */}
            <section id="how-it-works" className={s.block} aria-labelledby="flow-title">
              <ScrollReveal>
                <p className="eyebrow">How the model works</p>
                <h2 id="flow-title" className="section-title">
                  From dataset to interpretation.
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={0.05}>
                <Workflow steps={card?.preprocessing.steps ?? null} />
              </ScrollReveal>
              <ScrollReveal>
                <div className={s.summaryRow}>
                  <p>
                    {card
                      ? `Selected model: ${card.selected_model}. Test accuracy ${card.test_metrics.accuracy.toFixed(3)}, macro F1 ${card.test_metrics.macro.f1.toFixed(3)}, ROC-AUC ${card.test_metrics.roc_auc.toFixed(3)}.`
                      : 'The selected model and its evaluation summary appear here once model_card.json is added.'}
                  </p>
                  <Link className="text-link" to="/model-insights">
                    Full evaluation in Model Insights
                  </Link>
                </div>
              </ScrollReveal>
            </section>

            {/* ---------- 5. Limitations and ethics ---------- */}
            <section id="limitations" className={s.block} aria-labelledby="limits-title">
              <ScrollReveal>
                <p className="eyebrow">Limitations and ethics</p>
                <h2 id="limits-title" className="section-title">
                  What this model can’t tell you.
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={0.05}>
                <ul className={s.limitList}>
                  <li>
                    <strong>Small, single-clinic sample.</strong> About 300 patients from one clinic population, collected in
                    the 1980s.
                  </li>
                  <li>
                    <strong>A referred population.</strong> Records come from patients referred for angiography, not the
                    general public.
                  </li>
                  <li>
                    <strong>Possible bias.</strong> Most records are from male patients, so the model may behave differently
                    for other groups.
                  </li>
                  <li>
                    <strong>A label from one moment.</strong> The label reflects findings at the time of the study, not future
                    events.
                  </li>
                  <li>
                    <strong>An uncalibrated score.</strong> The model score is not a personal probability, confidence or risk.
                  </li>
                </ul>
              </ScrollReveal>
              <Accordion>
                <AccordionItem title="Why predictions must not be treated as diagnoses">
                  <p>
                    A classification only says which group of dataset records an input most resembles. It cannot examine a
                    person, see their history, or account for anything outside the 13 values. VentrIQ never presents a
                    prediction as a diagnosis, never phrases the score as a chance of disease, and never gives treatment or
                    emergency advice.
                  </p>
                </AccordionItem>
                <AccordionItem title="Privacy">
                  <p>
                    The form never asks for names, birth dates or contact details. Assessment values and results are never
                    stored in a database, local storage, session storage, cookies or logs, and no analytics tool captures
                    form values. Demonstrations use the three labelled dataset sample records. The project follows the Data
                    Privacy Act of 2012 (RA 10173).
                  </p>
                </AccordionItem>
                <AccordionItem title="Misuse risks and responsible presentation">
                  <p>
                    The main risk is someone treating a classification as medical advice. Every page that shows inputs or
                    results carries the educational-use disclaimer, the wording avoids diagnostic language, and the dataset
                    is cited with its CC BY 4.0 license respected.
                  </p>
                </AccordionItem>
              </Accordion>
            </section>
          </div>
        </div>
      </div>

      {/* ---------- 6. Closing statement ---------- */}
      <section ref={closing} id="disclaimer" className={`${s.closing} dark`} aria-labelledby="closing-title">
        <div className={`container ${s.closingInner}`}>
          <div className={s.closingLogo} aria-hidden="true">
            <LogoMark size={60} />
            <Wordmark />
          </div>
          <TextReveal as="h2" text={TAGLINE} className={s.closingTitle} />
          <ScrollReveal delay={0.3}>
            <div className={s.closingDisclaimer}>
              <p className={s.closingLabel}>Educational-use disclaimer</p>
              <DisclaimerNote variant="full" dark />
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
