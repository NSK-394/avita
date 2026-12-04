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

## Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:5173`
- `npm run build` — Run WCAG 2.2 contrast audit, brand SVG check, TypeScript check, and Vite production build
- `npm test` — Run Vitest unit tests
- `npm run test:e2e` — Run Playwright end-to-end tests against `http://localhost:5173` and backend on `http://localhost:8000`
- `npm run contrast` — Run WCAG 2.2 contrast audit (`scripts/contrast.mjs`)
