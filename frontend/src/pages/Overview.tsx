import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import s from './Overview.module.css';
import { useDocumentTitle } from '../hooks/hooks';
import { useScrollDirector, ramp } from '../hooks/useScrollDirector';
import { heartStore, HEART_PRESETS } from '../state/heartStore';
import { TextReveal, ScrollReveal } from '../components/motion/Motion';
import { Button, ButtonLink } from '../components/ui/Button';
import { DisclaimerNote } from '../components/ui/DisclaimerNote';
import { TAGLINE } from '../config/content';
import { FEATURE_SCHEMA } from '../config/featureSchema';
import { EcgLine, InputVisual, AnalysisVisual, ResultVisual, ExploreMotif } from '../components/overview/Visuals';

const STORY = [
  {
    tag: '01 · Discover',
    title: 'Behind every heartbeat is information waiting to be understood.',
    text: 'A cardiovascular record holds many measurements: age, blood pressure, cholesterol, the results of an exercise test. On their own, they are only numbers.',
  },
  {
    tag: '02 · Understand',
    title: 'Thirteen measurements describe each record.',
    text: 'The UCI Heart Disease (Cleveland) dataset describes every patient with the same 13 predictors. Each one is a point of information about the heart.',
  },
  {
    tag: '03 · Structure',
    title: 'Together, they become structured data.',
    text: 'Numbers keep their units. Categories keep their codes. Arranged the same way every time, the record becomes something a model can read.',
  },
];

const STAGES = [
  {
    n: '01',
    title: 'Input cardiovascular data',
    text: 'Fill in the 13 clinical values from a reliable record, or load one of three sample records from the dataset’s held-out test set.',
    Visual: InputVisual,
  },
  {
    n: '02',
    title: 'Machine learning analysis',
    text: 'The trained model applies the same preprocessing used in training, then classifies the record. Nothing is re-fitted, and nothing is guessed.',
    Visual: AnalysisVisual,
  },
  {
    n: '03',
    title: 'Understandable classification results',
    text: 'Read the predicted class in plain language, the model score for class 1, and the five inputs that influenced this prediction most.',
    Visual: ResultVisual,
  },
];

const EXPLORE = [
  {
    motif: 'ecg' as const,
    title: 'Cardiovascular data',
    text: 'Thirteen clinical predictors, from resting blood pressure to the thallium stress test, each explained in plain language.',
    to: '/about#features',
    cta: 'Meet the 13 features',
  },
  {
    motif: 'boundary' as const,
    title: 'Machine learning classification',
    text: 'Several algorithms, including a logistic regression baseline, compared with stratified cross-validation before one is selected.',
    to: '/model-insights#comparison',
    cta: 'Compare the algorithms',
  },
  {
    motif: 'bars' as const,
    title: 'Model interpretation',
    text: 'SHAP values show which inputs pushed a single prediction toward each class, and which matter most to the model overall.',
    to: '/model-insights#importance',
    cta: 'See what drives the model',
  },
  {
    motif: 'grid' as const,
    title: 'Dataset-driven analysis',
    text: 'Every result traces back to the Cleveland subset of the UCI Heart Disease dataset, with its limits stated openly.',
    to: '/about#dataset',
    cta: 'About the dataset',
  },
];

export default function Overview() {
  useDocumentTitle('');
  const reduced = useReducedMotion();
  const hero = useRef<HTMLElement>(null);
  const story = useRef<HTMLElement>(null);
  const pipeline = useRef<HTMLElement>(null);
  const explore = useRef<HTMLElement>(null);
  const cta = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState(0);
  const storyBar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    heartStore.resetNodes();
    heartStore.preset('hero');
  }, []);

  useScrollDirector([
    {
      ref: hero,
      onProgress: (p) =>
        heartStore.preset('hero', { scrollRotation: p * 0.9, cameraZ: 7.8 - p * 0.5, x: 0.42 - p * 0.12 }),
    },
    {
      ref: story,
      onProgress: (p) => {
        const d = HEART_PRESETS.data;
        heartStore.preset('data', {
          x: 0.42,
          scale: 0.88,
          nodes: ramp(p, 0.08, 0.45),
          links: ramp(p, 0.2, 0.55),
          labels: ramp(p, 0.3, 0.5) * (1 - ramp(p, 0.62, 0.7)),
          rings: ramp(p, 0.15, 0.5) * d.rings + ramp(p, 0.66, 0.85) * 0.45,
          solid: 1 - ramp(p, 0.64, 0.85) * 0.55,
          points: ramp(p, 0.66, 0.9) * 0.7,
          converge: ramp(p, 0.66, 0.9) * 0.6,
          opacity: 1 - ramp(p, 0.66, 0.85) * 0.35,
          cameraZ: 7.6 - ramp(p, 0, 0.6) * 0.9,
          scrollRotation: 0.9 + p * 1.6,
        });
        setStep(p < 0.34 ? 0 : p < 0.67 ? 1 : 2);
        if (storyBar.current) storyBar.current.style.transform = `scaleX(${p})`;
      },
    },
    {
      ref: pipeline,
      onProgress: (p) => {
        const st = Math.min(2, Math.floor(p * 3));
        heartStore.preset('pipeline', {
          converge: [0.15, 0.85, 0.35][st],
          solid: [0.5, 0.35, 0.7][st],
          pulse: [0.7, 1, 0.8][st],
          scrollRotation: 2.5 + p * 1.4,
        });
        setStage(st);
      },
    },
    { ref: explore, onProgress: () => heartStore.preset('hidden') },
    { ref: cta, onProgress: (p) => heartStore.preset('cta', { scrollRotation: 4 + p * 0.6 }) },
  ]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      {/* ---------- 1. Cinematic hero ---------- */}
      <section ref={hero} className={`${s.hero} dark`} aria-labelledby="hero-title">
        <div className="tech-grid" />
        <div className={s.heroGlow} />
        <div className={`container-wide ${s.heroInner}`}>
          <div className={s.heroCopy}>
            <motion.p className="eyebrow" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              CS 105 · Machine Learning · BSCS 4B
            </motion.p>
            <TextReveal as="h1" text="Understanding the Heart Through Intelligence." className={s.heroTitle} immediate delay={0.15} />
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className={s.tagline}>{TAGLINE}</p>
              <p className={s.heroLede}>
                Explore how cardiovascular data and machine learning come together to make complex information easier to
                understand.
              </p>
              <div className={s.ctaRow}>
                <Button variant="primaryDark" magnetic arrow onClick={() => scrollTo('story')}>
                  Explore VentrIQ
                </Button>
                <Button variant="secondaryDark" onClick={() => scrollTo('how-it-works')}>
                  How It Works
                </Button>
              </div>
            </motion.div>
          </div>
        </div>

        <motion.dl
          className={s.readouts}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.8 }}
        >
          <div>
            <dt>Dataset</dt>
            <dd>UCI Heart Disease · Cleveland</dd>
          </div>
          <div>
            <dt>Inputs</dt>
            <dd>13 clinical predictors</dd>
          </div>
          <div>
            <dt>Task</dt>
            <dd>Binary classification</dd>
          </div>
          <div>
            <dt>Explanation</dt>
            <dd>SHAP · top five inputs</dd>
          </div>
        </motion.dl>
        <EcgLine className={s.heroEcg} />
        <div className={s.scrollCue} aria-hidden="true">
          <span />
          Scroll
        </div>
      </section>

      {/* ---------- 2. The story of cardiovascular data ---------- */}
      <section id="story" ref={story} className={`${s.story} dark`} aria-label="The story of cardiovascular data">
        <div className={s.sticky}>
          <div className={`container-wide ${s.storyInner}`}>
            <div className={s.storyCopy}>
              <div className={s.stepDots} aria-hidden="true">
                {STORY.map((_, i) => (
                  <span key={i} className={i <= step ? s.stepDotOn : ''} />
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -16 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className={s.storyPanel}
                >
                  <p className="eyebrow">{STORY[step].tag}</p>
                  <h2 className={s.storyTitle}>{STORY[step].title}</h2>
                  <p className={s.storyText}>{STORY[step].text}</p>
                </motion.div>
              </AnimatePresence>
              <div className={s.storyProgress} aria-hidden="true">
                <span ref={storyBar} />
              </div>
            </div>

            <AnimatePresence>
              {step === 2 && (
                <motion.div
                  className={s.schema}
                  initial={reduced ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 24 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  aria-label="The 13 inputs as a structured record"
                >
                  <p className={s.schemaHead}>
                    <span>Structured record</span>
                    <span>13 fields</span>
                  </p>
                  <ol className={s.schemaList}>
                    {FEATURE_SCHEMA.map((f, i) => (
                      <motion.li
                        key={f.name}
                        initial={reduced ? false : { opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.15 + i * 0.035 }}
                      >
                        <code>{f.name}</code>
                        <span>{f.label}</span>
                        <em>{f.options ? `${f.options.length} codes` : f.unit === 'relative to rest' ? 'decimal' : f.unit}</em>
                      </motion.li>
                    ))}
                  </ol>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ---------- 3. From data to intelligence ---------- */}
      <section id="how-it-works" ref={pipeline} className={`${s.pipeline} dark`} aria-labelledby="how-title">
        <div className={s.sticky}>
          <div className={`container-wide ${s.pipelineInner}`}>
            <header className={s.pipelineHead}>
              <p className="eyebrow">How it works</p>
              <h2 id="how-title" className="section-title">
                From data to intelligence.
              </h2>
            </header>
            <ol className={s.rail} aria-label="Three stages">
              {STAGES.map((st, i) => (
                <li key={st.n} className={i === stage ? s.railActive : i < stage ? s.railDone : ''} aria-current={i === stage ? 'step' : undefined}>
                  <span className={s.railNum}>{st.n}</span>
                  <span className={s.railTitle}>{st.title}</span>
                </li>
              ))}
            </ol>
            <div className={s.stagePanel}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={stage}
                  className={s.stageContent}
                  initial={reduced ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -18 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className={s.stageVisual}>
                    {(() => {
                      const V = STAGES[stage].Visual;
                      return <V />;
                    })()}
                  </div>
                  <div>
                    <p className={s.stageNum}>Stage {STAGES[stage].n}</p>
                    <h3 className={s.stageTitle}>{STAGES[stage].title}</h3>
                    <p className={s.stageText}>{STAGES[stage].text}</p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
        {/* Non-sticky text alternative for assistive tech: all three stages at once. */}
        <ol className="visually-hidden">
          {STAGES.map((st) => (
            <li key={st.n}>
              {st.title}. {st.text}
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- 4. What VentrIQ explores ---------- */}
      <section ref={explore} className={`light ${s.explore}`} aria-labelledby="explore-title">
        <div className="container-wide">
          <ScrollReveal>
            <p className="eyebrow">What VentrIQ explores</p>
            <h2 id="explore-title" className="section-title">
              Four lenses on one dataset.
            </h2>
            <p className="section-lede">
              VentrIQ is an educational web app that uses a machine-learning model trained on the UCI Heart Disease
              (Cleveland) dataset to classify a set of clinical values. It then explains the result in plain language.
            </p>
          </ScrollReveal>
          <div className={s.exploreGrid}>
            {EXPLORE.map((e, i) => (
              <ScrollReveal key={e.title} delay={i * 0.08} as="article" className={s.exploreCard}>
                <ExploreMotif kind={e.motif} />
                <h3>{e.title}</h3>
                <p>{e.text}</p>
                <Link to={e.to} className={s.exploreLink}>
                  {e.cta}
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </ScrollReveal>
            ))}
          </div>
          <ScrollReveal className={s.notList}>
            <p className={s.notTitle}>What VentrIQ is not</p>
            <ul>
              <li>Not a diagnosis</li>
              <li>Not a medical device</li>
              <li>Not a predictor of future heart attacks or cardiac events</li>
            </ul>
          </ScrollReveal>
        </div>
      </section>

      {/* ---------- 5. Begin the experience ---------- */}
      <section ref={cta} className={`${s.cta} dark`} aria-labelledby="cta-title">
        <div className="tech-grid" />
        <div className={`container ${s.ctaInner}`}>
          <TextReveal as="h2" text="Start Exploring the Intelligence Within." className={s.ctaTitle} />
          <ScrollReveal delay={0.3}>
            <p className={s.ctaText}>
              Enter a record or load one of three sample records from the dataset, and see how the model classifies it and
              why.
            </p>
            <div className={s.ctaRow} style={{ justifyContent: 'center' }}>
              <ButtonLink to="/assessment" variant="primaryDark" magnetic arrow>
                Start Assessment
              </ButtonLink>
              <ButtonLink to="/model-insights" variant="secondaryDark">
                See how the model works
              </ButtonLink>
            </div>
            <p className={s.ctaAbout}>
              <Link className="text-link" to="/about">
                About the dataset and model
              </Link>
            </p>
            <div className={s.ctaDisclaimer}>
              <DisclaimerNote dark />
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
