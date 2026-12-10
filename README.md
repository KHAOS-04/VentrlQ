<p align="center">
  <img src="assets/VentrIQ_Banner.webp" alt="VentrIQ — Decoding Heart Health Through Data" width="100%">
</p>

<h1 align="center">VentrIQ</h1>

<p align="center">
  <b>Decoding Heart Health Through Data.</b><br>
  An educational machine-learning web application for cardiovascular data assessment.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-typed%20frontend-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-Build%20Tool-646CFF?logo=vite&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D%20Rendering-black?logo=threedotjs&logoColor=white">
  <img alt="React Three Fiber" src="https://img.shields.io/badge/React%20Three%20Fiber-3D%20React-20232A?logo=react&logoColor=61DAFB">
  <img alt="Vercel" src="https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel&logoColor=white">
</p>

---

## Overview

**VentrIQ** is an educational cardiovascular data assessment web application developed for the **CS 105 Data Science V - Final Project (BSCS 4B)**. The frontend is built with **React, TypeScript, and Vite** and is designed around the **UCI Heart Disease — Cleveland** dataset.

The application provides an interface for entering cardiovascular-related features, submitting an assessment to the project API, and presenting the returned model output. Supporting model information is supplied through a validated model card.

> **Important notice**  
> VentrIQ is an academic machine-learning prototype developed for educational and research demonstration purposes. It is not a medical device and does not provide a medical diagnosis. Its predictions must not be used to make treatment or emergency-care decisions. Consult a qualified healthcare professional for medical concerns.

Submitted By (BSCS 4B):<br>
Kia I. Soguilon, Kaye C. Emperado, Jean Pearl Aurora Labrador, Jose Mediavilla, Lyanne Jover, Kim Tionson,

## Project at a glance

| Area | Implementation |
|---|---|
| Frontend | React, TypeScript, Vite |
| Dataset | UCI Heart Disease — Cleveland subset |
| Backend integration | FastAPI (`GET /health`, `POST /predict`) |
| Model information | `src/data/model_card.json` |
| 3D rendering | Three.js, React Three Fiber |
| Deployment target | Vercel (frontend) |

## Getting started

### Prerequisites

- Node.js **20 or newer**
- npm
- Access to the VentrIQ backend for live assessment results

### Installation

From the frontend project directory:

```bash
npm install
```

Create a local environment file from the example:

```bash
cp .env.example .env
```

Set the backend URL in `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

The Vite development server is available at `http://localhost:5173` by default.

## Backend and model-card requirements

The frontend relies on two project components to display real model-backed information:

| Dependency | Expected location or interface | Used by |
|---|---|---|
| FastAPI backend | `VITE_API_BASE_URL`; exposes `GET /health` and `POST /predict` (project briefer C.7) | Assessment and Results |
| Model card | `src/data/model_card.json`, exported by the final notebook (project briefer C.6) | Model Insights, About, sample records, and coverage warnings |

Until these components are available, the site displays explicit **not available yet** states. It does not invent model metrics or prediction results. The required model-card structure and validation rules are documented in [`MODEL_CARD.md`](MODEL_CARD.md).

## Development without the trained model

A development-only mock API and placeholder model card are available for testing interface states. **They are not a trained model and must not be presented as real assessment results.**

Start the mock API:

```bash
npm run mock-api
```

In `.env.development.local`, enable the development fixtures:

```env
VITE_USE_DEV_FIXTURES=true
```

Then run the frontend in a separate terminal:

```bash
npm run dev
```

Development safeguards:

- `dev/mock-server.mjs` implements the API contract with a toy formula for testing loading, success, and error states.
- Mock responses identify themselves with `"mock": true` and `model_name: "DEV MOCK (not a trained model)"`.
- Supported mock error modes: `MOCK_MODE=slow`, `error`, `malformed`, or `422`.
- `dev/fixtures/model_card.placeholder.json` is used only during development when `VITE_USE_DEV_FIXTURES=true`; it is not included in a production build.
- When mock data or fixtures are active, every page displays a striped **Development data** banner.

## Application structure

```text
src/
├── config/
│   ├── featureSchema.ts       # Single source of truth for the 13 input features
│   └── content.ts             # Tagline, disclaimer, citation, and result wording
├── services/
│   ├── predictionService.ts   # Health check, prediction request, timeout, parsing, errors
│   └── modelCardService.ts    # Loads and validates model_card.json
├── utils/
│   └── validation.ts          # Input validation rules; does not clamp, round, or recode
├── pages/                     # Overview, Assessment, Results, ModelInsights, About, NotFound
├── components/
│   ├── 3d/                    # Procedural 3D heart
│   └── ...                    # Assessment, results, insights, about, overview, UI, layout, motion
├── state/
│   └── heartStore.ts          # Per-page heart states and interaction progress
└── styles/
    └── tokens.css             # Brand colors, typography, and spacing tokens
```

## 3D heart experience

A shared 3D heart visual system provides page-specific visual states throughout the application:

- **Overview:** introductory hero state.
- **Assessment:** feature nodes illuminate as form fields are completed.
- **Processing:** visual data flow while a request is running.
- **Results:** explained features are highlighted according to the returned SHAP direction, when available.
- **Model Insights:** a data point-cloud presentation.
- **About:** a calm, complete-heart state.

The scene uses one persistent canvas rather than creating a separate scene for every page. It is lazy-loaded after the first paint, pauses when hidden or when the browser tab is in the background, and reduces geometry and pixel ratio on phones and lower-core devices. When `prefers-reduced-motion` is enabled, the heart is presented as a still image and animation/scroll motion is removed. A static illustration is used when WebGL is unavailable.

## Privacy

The frontend does not store assessment values in local storage or session storage and does not use cookies or analytics. Results are passed to `/results` through router state; refreshing that page displays **No result to display**.

## Quality checks

Run the project's checks before submitting changes:

```bash
npm run typecheck
npm run lint
npm run build
```

For a local production-build preview:

```bash
npm run preview
```

## Deployment

The frontend is configured for deployment on **Vercel** with the following settings:

| Setting | Value |
|---|---|
| Root directory | `frontend/` |
| Build command | `npm run build` |
| Output directory | `dist/` |
| Environment variable | `VITE_API_BASE_URL=<deployed backend URL>` |

`vercel.json` rewrites application paths to `index.html` so routes such as `/results` continue to work when refreshed. Values prefixed with `VITE_` are exposed to the browser; **never place secrets in frontend environment variables**.

### Live deployment

| Part | Platform | URL |
|---|---|---|
| Frontend | Vercel | https://ventrlq.vercel.app |
| Backend API | Render | https://ventriq-api.onrender.com |

### Backend (Render)

| Setting | Value |
|---|---|
| Root directory | `backend/` |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Environment variables | `PYTHON_VERSION` = `3.11.9`, `ALLOWED_ORIGINS` = the Vercel URL |

These settings are also written in `render.yaml`.

**Deploy order:** Render, then Vercel, then set `ALLOWED_ORIGINS` on Render.
The first request on Render's free plan can take up to a minute while the service wakes up.

## Dataset reference

Janosi, A., Steinbrunn, W., Pfisterer, M., & Detrano, R. (1989). *Heart Disease* [Dataset]. UCI Machine Learning Repository. [https://doi.org/10.24432/C52P4X](https://doi.org/10.24432/C52P4X) (CC BY 4.0).

---

<div align="center">
  <sub>VentrIQ · CS 105 Data Science Final Project · BSCS 4B</sub>
</div>
