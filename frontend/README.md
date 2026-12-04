# AVITA Frontend

Digital Child-Safety Clearance Verification System wired to the AVITA FastAPI backend.

## Running together (dev)

1. Start the backend on port `8000` (see root `README.md` "Running (dev)"):
   ```bash
   .venv/Scripts/python -m uvicorn app.main:create_app --factory --reload --port 8000
   ```
2. Configure `frontend/.env` from `frontend/.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Install and start Vite on port `5173` (allowed by backend CORS):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## Login and screens

The app opens on a demo login (`/login`): click an account, its username and the dummy password `demo` fill in, press **Log in**. There is no real authentication; only the role and ref are kept in `sessionStorage`. Each role opens only its own screen, and every role can open the attack demo.

| Role | Route | Screen |
|---|---|---|
| Police reviewer | `/police/dashboard` | workers, cases, Issue, status buttons, **Issue after PCC** for a revoked worker |
| Worker W-01, W-02, W-03 | `/wallet/dashboard` | own clearance (`GET /wallet/{ref}`), request inbox with the consent panel, direct presentation |
| Greenfield Public School | `/school/dashboard` | staff roster, **Request verification**, requests table, **Verify**, nightly check, gate check |
| any login | `/attack/dashboard` | the five attacks |

School and worker screens show only a `worker_ref` and a role label (never a display name) and never a credential id.

## Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:5173`
- `npm run build` — Run WCAG 2.2 contrast audit, brand SVG check, TypeScript check, and Vite production build
- `npm test` — Run Vitest unit tests
- `npm run test:e2e` — Run Playwright end-to-end tests against `http://localhost:5173` and a **mock** backend on `http://localhost:8000` (one test at a time: the backend is shared; never run against a live backend)
- `npm run contrast` — Run WCAG 2.2 contrast audit (`scripts/contrast.mjs`)
