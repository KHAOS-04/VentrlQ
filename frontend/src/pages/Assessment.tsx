import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import s from '../components/assessment/Assessment.module.css';
import { useDocumentTitle } from '../hooks/hooks';
import { useModelCard } from '../hooks/ModelCardProvider';
import { heartStore } from '../state/heartStore';
import { stageLayer } from '../state/stageLayer';
import { devMockState } from '../state/devMock';
import { FEATURE_SCHEMA, SECTIONS, SCHEMA_BY_NAME } from '../config/featureSchema';
import { FEATURE_NAMES, type FeatureName, type FieldErrors, type FormValues } from '../types/assessment';
import type { PredictionError, ResultsRouteState } from '../types/prediction';
import { emptyForm, isFieldComplete, toRecord, validateAll, validateField, coverageWarning } from '../utils/validation';
import { checkHealth, predict, type HealthStatus } from '../services/predictionService';
import { NumberField, SelectField, YesNoField } from '../components/assessment/Fields';
import { AssessmentSection, FormErrorSummary, ProgressIndicator, SampleRecordMenu, ServiceStatus } from '../components/assessment/Parts';
import { ProcessingOverlay, type ProcessingPhase } from '../components/assessment/ProcessingOverlay';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { DisclaimerNote } from '../components/ui/DisclaimerNote';
import { TextReveal } from '../components/motion/Motion';

type Status = { kind: 'idle' } | { kind: 'submitting'; phase: ProcessingPhase } | { kind: 'error'; error: PredictionError };

export default function Assessment() {
  useDocumentTitle('Risk Assessment');
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const card = useModelCard();

  const [values, setValues] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [summaryErrors, setSummaryErrors] = useState<FieldErrors | null>(null);
  const [apiExtra, setApiExtra] = useState<string[]>([]);
  const [sample, setSample] = useState<{ id: number; edited: boolean } | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [slow, setSlow] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [health, setHealth] = useState<HealthStatus>('checking');

  const summaryRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const heroRef = useRef<HTMLElement>(null);
  const submitting = status.kind === 'submitting';

  // Wake the backend in the background (briefer B.2) and show its state honestly.
  useEffect(() => {
    const ctrl = new AbortController();
    checkHealth(ctrl.signal).then((h) => {
      if (ctrl.signal.aborted) return;
      setHealth(h.status);
      if (h.mock) devMockState.set(true);
    });
    return () => ctrl.abort();
  }, []);

  const complete = useMemo(
    () => Object.fromEntries(FEATURE_NAMES.map((n) => [n, isFieldComplete(n, values[n])])) as Record<FeatureName, boolean>,
    [values],
  );
  const doneCount = Object.values(complete).filter(Boolean).length;

  const warnings = useMemo(() => {
    const w: Partial<Record<FeatureName, string>> = {};
    for (const n of FEATURE_NAMES) {
      if (!errors[n]) {
        const msg = coverageWarning(n, values[n], card);
        if (msg) w[n] = msg;
      }
    }
    return w;
  }, [values, errors, card]);

  // The heart mirrors the form: each completed field lights its feature node.
  useEffect(() => {
    heartStore.resetNodes();
    heartStore.preset('assessment');
    const onScroll = () => {
      const hero = heroRef.current;
      if (!hero || stageLayer.get()) return;
      const past = hero.getBoundingClientRect().bottom < window.innerHeight * 0.35;
      if (past && heartStore.target.opacity !== 0) heartStore.preset('hidden');
      if (!past && heartStore.target.opacity === 0) heartStore.preset('assessment');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      abortRef.current?.abort();
      stageLayer.set(false);
    };
  }, []);
  useEffect(() => {
    heartStore.setNodes(FEATURE_NAMES.map((n) => (complete[n] ? 1 : 0)));
  }, [complete]);

  const setField = useCallback((name: FeatureName, v: string) => {
    setValues((prev) => ({ ...prev, [name]: v }));
    setSample((smp) => (smp ? { ...smp, edited: true } : smp));
    // Clear an error as soon as the value becomes valid; otherwise wait for blur.
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const msg = validateField(name, v);
      const next = { ...prev };
      if (msg) next[name] = msg;
      else delete next[name];
      return next;
    });
    // Category/yes-no choices are complete the moment they are made.
    if (SCHEMA_BY_NAME[name].options) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }, []);

  const blurField = (name: FeatureName) => {
    const msg = validateField(name, values[name]);
    setErrors((prev) => {
      const next = { ...prev };
      // Don't nag about an empty field the user only tabbed through; required errors show on submit.
      if (msg && values[name].trim() !== '') next[name] = msg;
      else if (!msg) delete next[name];
      return next;
    });
  };

  const loadSample = (id: number) => {
    const smp = card?.samples.find((x) => x.id === id);
    if (!smp) return;
    setValues(Object.fromEntries(FEATURE_NAMES.map((n) => [n, String(smp.values[n])])) as FormValues);
    setErrors({});
    setSummaryErrors(null);
    setApiExtra([]);
    setStatus({ kind: 'idle' });
    setSample({ id, edited: false });
  };

  const reset = () => {
    setValues(emptyForm());
    setErrors({});
    setSummaryErrors(null);
    setApiExtra([]);
    setSample(null);
    setStatus({ kind: 'idle' });
    setConfirmReset(false);
    document.getElementById('field-age')?.focus();
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    const { errors: errs } = validateAll(values, card);
    setErrors(errs);
    setApiExtra([]);
    if (Object.keys(errs).length) {
      setSummaryErrors(errs);
      setStatus({ kind: 'idle' });
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSummaryErrors(null);

    const record = toRecord(values);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setStatus({ kind: 'submitting', phase: 'sending' });
    setSlow(false);
    stageLayer.set(true);
    heartStore.preset('processing');
    const slowTimer = window.setTimeout(() => setSlow(true), 5000);

    const result = await predict(record, ctrl.signal);
    window.clearTimeout(slowTimer);

    if (result.ok) {
      if (result.data.mock) devMockState.set(true);
      setStatus({ kind: 'submitting', phase: 'interpreting' });
      const state: ResultsRouteState = {
        response: result.data,
        input: record,
        sampleId: sample && !sample.edited ? sample.id : undefined,
      };
      window.setTimeout(() => {
        navigate('/results', { state });
      }, reduced ? 150 : 900);
      return;
    }

    // Failure: unlock, keep every value, and explain.
    stageLayer.set(false);
    heartStore.preset('assessment');
    const err = result.error;
    if (err.kind === 'aborted') {
      setStatus({ kind: 'idle' });
      return;
    }
    if (err.kind === 'validation') {
      const mapped: FieldErrors = {};
      const extra: string[] = [];
      for (const fe of err.fieldErrors ?? []) {
        if (fe.field && (FEATURE_NAMES as readonly string[]).includes(fe.field)) mapped[fe.field as FeatureName] = fe.message;
        else extra.push(fe.message);
      }
      if (!Object.keys(mapped).length && !extra.length) extra.push(err.message);
      setErrors(mapped);
      setSummaryErrors(mapped);
      setApiExtra(extra);
      setStatus({ kind: 'idle' });
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setStatus({ kind: 'error', error: err });
    requestAnimationFrame(() => errorRef.current?.focus());
  };

  const cancel = () => abortRef.current?.abort();

  const renderField = (name: FeatureName) => {
    const entry = SCHEMA_BY_NAME[name];
    const props = {
      entry,
      value: values[name],
      error: errors[name],
      warning: warnings[name],
      disabled: submitting,
      onChange: (v: string) => setField(name, v),
      onBlur: () => blurField(name),
      complete: complete[name],
    };
    if (entry.kind === 'binary') return <YesNoField key={name} {...props} />;
    if (entry.kind === 'category') return <SelectField key={name} {...props} />;
    return <NumberField key={name} {...props} />;
  };

  return (
    <>
      {/* ---------- Introduction ---------- */}
      <section ref={heroRef} className={`${s.hero} dark`} aria-labelledby="assess-title">
        <div className="tech-grid" />
        <div className="container-wide">
          <div className={s.heroCopy}>
            <p className="eyebrow">Risk Assessment</p>
            <TextReveal as="h1" text="Let’s Understand the Data." className={s.heroTitle} immediate delay={0.1} />
            <motion.div initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }}>
              <p className={s.heroLede}>
                Provide the cardiovascular-related measurements required by the machine learning model to generate an
                educational classification result.
              </p>
              <p className={s.heroNote}>
                Enter values from a reliable clinical record or load a sample record. This form collects dataset-compatible
                values; it does not perform an examination.
              </p>
              <div className={s.heroMeta}>
                <ServiceStatus status={health} />
                <a className={s.jump} href="#assessment-form">
                  Go to the form
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 3v9M4.5 8.5 8 12l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------- Focused form ---------- */}
      <section id="assessment-form" className={`light ${s.formArea}`} aria-label="Assessment form">
        <div className={`container-wide ${s.layout}`}>
          <aside className={s.aside} aria-label="Assessment progress">
            <div className={s.asideInner}>
              <ProgressIndicator complete={complete} />
              <SampleRecordMenu card={card} disabled={submitting} onLoad={loadSample} />
            </div>
          </aside>

          <form className={s.form} onSubmit={submit} noValidate aria-describedby="required-legend" aria-busy={submitting}>
            <p id="required-legend" className={s.legend}>
              <span aria-hidden="true">*</span> All fields are required.
            </p>

            <AnimatePresence>
              {sample && (
                <motion.div key="sample" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <Alert tone="info" role="status" title={`Sample record ${sample.id} loaded from the held-out test set.`}>
                    {sample.edited
                      ? 'You have edited some values, so the result will not be labelled as this sample.'
                      : 'Educational example. Values stay editable.'}
                  </Alert>
                </motion.div>
              )}
            </AnimatePresence>

            {summaryErrors && (Object.keys(summaryErrors).length > 0 || apiExtra.length > 0) && (
              <FormErrorSummary ref={summaryRef} errors={summaryErrors} extra={apiExtra} />
            )}

            {status.kind === 'error' && (
              <Alert
                ref={errorRef}
                tone="error"
                role="alert"
                title={status.error.message}
                action={
                  status.error.kind !== 'config' ? (
                    <Button variant="secondary" size="small" onClick={() => submit()}>
                      Retry
                    </Button>
                  ) : undefined
                }
              >
                Your values are still in the form.
              </Alert>
            )}

            {SECTIONS.map((sec) => {
              const fields = FEATURE_SCHEMA.filter((f) => f.section === sec.id);
              return (
                <AssessmentSection
                  key={sec.id}
                  id={sec.id}
                  letter={sec.letter}
                  title={sec.title}
                  intro={sec.intro}
                  done={fields.filter((f) => complete[f.name]).length}
                  total={fields.length}
                >
                  {fields.map((f) => renderField(f.name))}
                </AssessmentSection>
              );
            })}

            <div className={s.actions}>
              <div className={s.resetWrap}>
                {confirmReset ? (
                  <div className={s.confirm} role="group" aria-label="Confirm reset">
                    <span>Clear all fields?</span>
                    <Button variant="secondary" size="small" onClick={reset} autoFocus>
                      Clear
                    </Button>
                    <Button variant="ghost" size="small" onClick={() => setConfirmReset(false)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmReset(true)} disabled={submitting}>
                    Reset
                  </Button>
                )}
              </div>
              <Button type="submit" variant="primary" magnetic arrow loading={submitting}>
                {submitting ? 'Analyzing…' : 'Analyze Record'}
              </Button>
            </div>
            <p className={s.progressText} aria-live="polite">
              {doneCount} of 13 fields complete
            </p>

            <DisclaimerNote />
          </form>
        </div>
      </section>

      <AnimatePresence>
        {status.kind === 'submitting' && <ProcessingOverlay key="overlay" phase={status.phase} slow={slow} onCancel={cancel} />}
      </AnimatePresence>
    </>
  );
}
