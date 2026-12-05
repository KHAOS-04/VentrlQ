# VentrIQ frontend

*Decoding Heart Health Through Data.*

React + TypeScript + Vite frontend for VentrIQ, the CS 105 Data Science V (BSCS 4B) educational machine-learning web app built on the UCI Heart Disease (Cleveland) dataset. It follows the team's **VentrIQ Website Project Briefer** (routes, 13-feature schema, API contract, wording, disclaimer).

> VentrIQ is an academic machine-learning prototype developed for educational and research demonstration purposes. It is not a medical device and does not provide a medical diagnosis.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env            # VITE_API_BASE_URL=http://localhost:8000
npm run dev                     # http://localhost:5173
```

The site needs two things from the rest of the project to show real results:

| What | Where it goes | Used by |
|---|---|---|
| The FastAPI backend (`GET /health`, `POST /predict`, briefer C.7) | running at `VITE_API_BASE_URL` | Assessment and Results |
| `model_card.json` exported by the final notebook (briefer C.6) | `src/data/model_card.json` | Model Insights, About, sample records, coverage warnings |

Until they exist, the site shows clear "not available yet" states. It never fills in made-up metrics or predictions. See [MODEL_CARD.md](MODEL_CARD.md) for the exact JSON shape the site validates.

### Developing without the backend or model card (dev only)

```bash
npm run mock-api                # dev mock API on :8000 (NOT a model)
echo "VITE_USE_DEV_FIXTURES=true" >> .env.development.local
npm run dev
```

- `dev/mock-server.mjs` implements the API contract with a toy formula so loading, success and error states can be tested. Responses carry `"mock": true` and `model_name: "DEV MOCK (not a trained model)"`. Error modes: `MOCK_MODE=slow|error|malformed|422 npm run mock-api`.
- `dev/fixtures/model_card.placeholder.json` is placeholder data for layout checks. It loads only in `npm run dev` with `VITE_USE_DEV_FIXTURES=true` and is never included in a production build.
- Whenever either is in use, every page shows a striped **Development data** banner.

## Build and deploy (Vercel)

```bash
npm run build                   # type-checks, then outputs dist/
npm run preview
```

Vercel: root `frontend/`, build `npm run build`, output `dist/`, environment variable `VITE_API_BASE_URL=<Render URL>`. `vercel.json` rewrites every path to `index.html` so `/results` etc. work on refresh. `VITE_` variables are public: never put secrets in them.

## How it is organised

```
src/
  config/featureSchema.ts   single source of truth for the 13 inputs (names, labels, codes, help text)
  config/content.ts         exact tagline, disclaimer, citation, result wording
  services/predictionService.ts   GET /health, POST /predict, 60 s timeout, error mapping, strict response parsing
  services/modelCardService.ts    loads and validates src/data/model_card.json
  utils/validation.ts       briefer B.2.4 rules plus hard input limits; never clamps, rounds or recodes
  pages/                    Overview, Assessment, Results, ModelInsights, About, NotFound
  components/3d/            the procedural 3D heart (Three.js + React Three Fiber)
  components/assessment|results|insights|about|overview|ui|layout|motion
  state/heartStore.ts       per-page "states" of the heart, driven by scroll and form progress
  styles/tokens.css         VentrIQ palette, type and spacing tokens
```

### The 3D heart

- One persistent canvas behind every page (no duplicate scenes), lazy-loaded after first paint.
- Original procedural geometry: deformed surface with grooves, atria and auricles; great vessels; coronary paths with travelling light pulses; 13 feature nodes.
- Each page sets a state: hero (Overview), lighting a node per completed field (Assessment), drawing data in while the request runs (processing), colouring the explained features by SHAP direction (Results), a data point-cloud view (Model Insights), and a calm complete heart (About).
- Rendering pauses when the heart is hidden or the tab is in the background. Lower geometry and pixel ratio on phones and low-core devices.
- `prefers-reduced-motion`: the heart is drawn as a still image, animations and scroll motion are removed. Without WebGL, a static illustration is shown.

### Input limits (frontend and API must match)

The five numeric inputs have hard limits. A value outside them blocks submission with a message; it is never clamped, rounded or replaced. The limits are set a little wider than what the UCI Cleveland data contains, so realistic patients are not rejected. Values inside the limits but outside the model's training range still go through, with the soft coverage warning from `model_card.json`.

| Field | Hard limit (inclusive) | Cleveland observed range | Type |
|---|---|---|---|
| `age` | 18–100 years | 29–77 | whole number |
| `trestbps` | 80–220 mmHg | 94–200 | whole number |
| `chol` | 100–600 mg/dL | 126–564 | whole number |
| `thalach` | 60–220 bpm | 71–202 | whole number |
| `oldpeak` | 0.0–7.0 | 0.0–6.2 | decimal |

Source of truth: `min`/`max` in `src/config/featureSchema.ts` (used by validation, the input attributes and the help text). The FastAPI Pydantic schema should mirror them, for example `age: int = Field(ge=18, le=100)` and `oldpeak: float = Field(ge=0, le=7.0)`, and return 422 for anything outside. `dev/mock-server.mjs` copies the same table.

### Privacy

No assessment values are stored (no local/session storage, cookies or analytics). Results travel to `/results` in router state only, so a refresh shows "No result to display".

## Checks

```bash
npm run typecheck
npm run lint
```

Dataset: Janosi, A., Steinbrunn, W., Pfisterer, M., & Detrano, R. (1989). *Heart Disease* [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C52P4X (CC BY 4.0)
