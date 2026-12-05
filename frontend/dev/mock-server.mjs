/**
 * VentrIQ DEVELOPMENT MOCK API. Not a model.
 *
 * Implements the briefer C.7 contract (GET /health, POST /predict) so the frontend's
 * loading, success and error states can be exercised before the real FastAPI backend exists.
 * Its "predictions" come from a toy hand-written formula, are marked with "mock": true and a
 * model_name that says so, and the site shows a "Development data" banner whenever it is used.
 *
 *   node dev/mock-server.mjs                 # normal responses on http://localhost:8000
 *   MOCK_MODE=slow node dev/mock-server.mjs  # 8 s delay (tests the "waking up" message)
 *   MOCK_MODE=error node dev/mock-server.mjs # 500 on /predict
 *   MOCK_MODE=malformed node dev/mock-server.mjs
 *   MOCK_MODE=422 node dev/mock-server.mjs   # rejects chol as a server-side validation error
 */
import http from 'node:http';

const PORT = Number(process.env.PORT ?? 8000);
const MODE = process.env.MOCK_MODE ?? 'normal';
const ALLOWED_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];

const CODES = { sex: [0, 1], cp: [1, 2, 3, 4], fbs: [0, 1], restecg: [0, 1, 2], exang: [0, 1], slope: [1, 2, 3], ca: [0, 1, 2, 3], thal: [3, 6, 7] };
const INTS = ['age', 'trestbps', 'chol', 'thalach'];
// Hard limits: keep in sync with min/max in src/config/featureSchema.ts (the real FastAPI schema mirrors them too).
const LIMITS = { age: [18, 100], trestbps: [80, 220], chol: [100, 600], thalach: [60, 220], oldpeak: [0, 7] };
const FIELDS = ['age', 'sex', 'cp', 'trestbps', 'chol', 'fbs', 'restecg', 'thalach', 'exang', 'oldpeak', 'slope', 'ca', 'thal'];

function validate(body) {
  const errors = [];
  for (const f of FIELDS) {
    const v = body?.[f];
    if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push({ field: f, message: 'Field required.' }); continue; }
    if (CODES[f] && !CODES[f].includes(v)) errors.push({ field: f, message: 'Value is not an allowed code.' });
    if (INTS.includes(f) && !Number.isInteger(v)) errors.push({ field: f, message: 'Value must be a whole number.' });
    if (LIMITS[f] && (v < LIMITS[f][0] || v > LIMITS[f][1])) errors.push({ field: f, message: `Value must be from ${LIMITS[f][0]} to ${LIMITS[f][1]}.` });
  }
  return errors;
}

// Toy, hand-written contributions. NOT SHAP, NOT a trained model.
function toyContributions(r) {
  return {
    age: (r.age - 54) * 0.01,
    sex: r.sex === 1 ? 0.12 : -0.12,
    cp: r.cp === 4 ? 0.35 : -0.2,
    trestbps: (r.trestbps - 130) * 0.003,
    chol: (r.chol - 245) * 0.0008,
    fbs: r.fbs ? 0.02 : -0.01,
    restecg: r.restecg ? 0.04 : -0.03,
    thalach: (150 - r.thalach) * 0.006,
    exang: r.exang ? 0.22 : -0.12,
    oldpeak: (r.oldpeak - 1) * 0.14,
    slope: r.slope === 1 ? -0.14 : 0.1,
    ca: (r.ca - 0.6) * 0.3,
    thal: r.thal === 3 ? -0.28 : 0.3,
  };
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  }
}

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

http
  .createServer(async (req, res) => {
    cors(req, res);
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    if (req.method === 'GET' && req.url === '/health') return send(res, 200, { status: 'ok', mock: true });
    if (req.method === 'POST' && req.url === '/predict') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      let body;
      try { body = JSON.parse(raw); } catch { return send(res, 422, { errors: [{ field: null, message: 'Body must be JSON.' }] }); }
      await sleep(MODE === 'slow' ? 8000 : 900);
      if (MODE === 'error') return send(res, 500, { errors: [{ field: null, message: 'Prediction service error.' }] });
      if (MODE === 'malformed') return send(res, 200, { prediction: 'maybe' });
      if (MODE === '422') return send(res, 422, { errors: [{ field: 'chol', message: 'Value must be from 100 to 600.' }, { field: null, message: 'Mock server-side validation error.' }] });
      const errors = validate(body);
      if (errors.length) return send(res, 422, { errors });
      const contrib = toyContributions(body);
      const z = -0.1 + Object.values(contrib).reduce((a, b) => a + b, 0);
      const score = 1 / (1 + Math.exp(-z * 2.2));
      const prediction = score >= 0.5 ? 1 : 0;
      const explanation = Object.entries(contrib)
        .map(([feature, contribution]) => ({ feature, value: body[feature], contribution: Math.round(contribution * 1000) / 1000 }))
        .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
        .slice(0, 5);
      return send(res, 200, {
        prediction,
        prediction_label: prediction ? 'Angiographic heart disease recorded' : 'No angiographic heart disease recorded',
        probability: Math.round(score * 1000) / 1000,
        model_name: 'DEV MOCK (not a trained model)',
        explanation,
        mock: true,
      });
    }
    send(res, 404, { errors: [{ field: null, message: 'Not found.' }] });
  })
  .listen(PORT, () => console.log(`VentrIQ DEV MOCK API (mode: ${MODE}) on http://localhost:${PORT}. Not a model.`));
