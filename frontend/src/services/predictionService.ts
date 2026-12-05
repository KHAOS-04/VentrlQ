import { FEATURE_NAMES, type AssessmentRecord } from '../types/assessment';
import type { ApiFieldError, PredictionResponse, PredictionResult } from '../types/prediction';
import { isFeatureName } from '../config/featureSchema';

/**
 * All HTTP calls live here (briefer C.7, C.9).
 * Base URL comes from VITE_API_BASE_URL. Every failure becomes one user-facing state;
 * nothing is ever invented when the service fails.
 */
const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');
export const API_CONFIGURED = API_BASE_URL.length > 0;

export const PREDICT_TIMEOUT_MS = 60_000;
const HEALTH_TIMEOUT_MS = 60_000;

export const MESSAGES = {
  server: 'Something went wrong while analyzing this record. Please try again.',
  network: 'The prediction service could not be reached. Check your connection and try again.',
  malformed: 'The result could not be displayed. Please try again.',
  config: 'The prediction service address is not configured for this build (VITE_API_BASE_URL).',
  validation: 'Some values were not accepted by the model service. Check the highlighted fields.',
  aborted: 'Analysis cancelled. Your values are still in the form.',
} as const;

export type HealthStatus = 'checking' | 'online' | 'offline' | 'unconfigured';

export async function checkHealth(signal?: AbortSignal): Promise<{ status: HealthStatus; mock: boolean }> {
  if (!API_CONFIGURED) return { status: 'unconfigured', mock: false };
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  signal?.addEventListener('abort', () => controller.abort());
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { signal: controller.signal });
    if (!res.ok) return { status: 'offline', mock: false };
    const body: unknown = await res.json().catch(() => null);
    const ok = isObj(body) && body.status === 'ok';
    return { status: ok ? 'online' : 'offline', mock: ok && body.mock === true };
  } catch {
    return { status: 'offline', mock: false };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function predict(record: AssessmentRecord, signal?: AbortSignal): Promise<PredictionResult> {
  if (!API_CONFIGURED) return { ok: false, error: { kind: 'config', message: MESSAGES.config } };

  // Send exactly the 13 fields, with their exact names and codes. No recoding, no clamping.
  const body: Record<string, number> = {};
  for (const name of FEATURE_NAMES) body[name] = record[name];

  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, PREDICT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (res.status === 422) {
      const errBody: unknown = await res.json().catch(() => null);
      return {
        ok: false,
        error: { kind: 'validation', message: MESSAGES.validation, fieldErrors: parseFieldErrors(errBody) },
      };
    }
    if (!res.ok) return { ok: false, error: { kind: 'server', message: MESSAGES.server } };

    const json: unknown = await res.json().catch(() => undefined);
    const parsed = parsePredictionResponse(json);
    if (!parsed) return { ok: false, error: { kind: 'malformed', message: MESSAGES.malformed } };
    return { ok: true, data: parsed };
  } catch {
    if (timedOut) return { ok: false, error: { kind: 'timeout', message: MESSAGES.network } };
    if (signal?.aborted) return { ok: false, error: { kind: 'aborted', message: MESSAGES.aborted } };
    return { ok: false, error: { kind: 'network', message: MESSAGES.network } };
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function parseFieldErrors(body: unknown): ApiFieldError[] {
  if (!isObj(body) || !Array.isArray(body.errors)) return [];
  return body.errors
    .filter(isObj)
    .map((e) => ({
      field: typeof e.field === 'string' ? e.field : null,
      // Only keep short, plain messages; never show anything resembling a trace.
      message: typeof e.message === 'string' && e.message.length < 200 ? e.message : 'This value was not accepted.',
    }));
}

/** Strict parse against the C.7 contract. Returns null rather than guessing. */
export function parsePredictionResponse(json: unknown): PredictionResponse | null {
  if (!isObj(json)) return null;
  const { prediction, prediction_label, probability, model_name, explanation, mock } = json;
  if (prediction !== 0 && prediction !== 1) return null;
  if (typeof prediction_label !== 'string') return null;
  if (typeof probability !== 'number' || !Number.isFinite(probability) || probability < 0 || probability > 1)
    return null;
  if (typeof model_name !== 'string' || model_name.length === 0) return null;
  if (!Array.isArray(explanation) || explanation.length === 0 || explanation.length > 13) return null;
  const items = [];
  for (const raw of explanation) {
    if (!isObj(raw)) return null;
    if (!isFeatureName(raw.feature)) return null;
    if (typeof raw.contribution !== 'number' || !Number.isFinite(raw.contribution)) return null;
    const value = typeof raw.value === 'number' ? raw.value : Number(raw.value);
    if (!Number.isFinite(value)) return null;
    items.push({ feature: raw.feature, value, contribution: raw.contribution });
  }
  return {
    prediction,
    prediction_label,
    probability,
    model_name,
    explanation: items,
    mock: mock === true,
  };
}
