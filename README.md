# CloudWise

## 1. Project Overview
CloudWise recommends cloud service and deployment models and compares monthly costs with elasticity simulations.

## 2. System Parameters
All system parameters, utilisation targets, and rate-card pricing live in a single file: [src/config.ts](src/config.ts).

## 3. Technical Architecture
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS, Recharts) running on **Vercel (PaaS)**. Vercel is a Platform as a Service because it builds, deploys, and scales our Next.js app without us managing servers or the OS.
- **Backend**: Stateless Next.js API Routes (`/api/health`, `/api/estimate`, `/api/scenarios`, `/api/scenarios/[id]`) running on **Vercel Serverless Functions (PaaS)**.
- **Database**: PostgreSQL running on **Neon (Managed DB / PaaS)** via `DATABASE_URL`. Neon manages database provisioning, storage, and scaling automatically.

## 4. Proof of Zero Cost
- **Vercel Hobby Tier**: Free hosting, HTTPS, and serverless functions (no credit card required).
- **Neon Free Tier**: Free serverless Postgres database (no credit card required).
- **Open-Source Stack**: Next.js, React, Tailwind CSS, Recharts, and Vitest are all free and open source.

## 5. Scaling to 800 Users
- **What fails first**: At 800 concurrent users, **Neon free-tier connection limits** and **Vercel free-tier serverless function quotas/concurrency** are the first bottlenecks.
- **How serverless and pooling handle it**:
  - **Stateless Serverless Functions**: Because CloudWise stores no in-memory session state, Vercel can scale function instances horizontally per request.
  - **Neon Serverless Driver & Connection Pooling**: `@neondatabase/serverless` uses HTTP/WebSocket-friendly pooled connections so short-lived serverless functions do not exhaust Postgres connection slots.

## 6. Setup and API
1. Copy `.env.example` to `.env.local` and set `ROLL_NO` and `DATABASE_URL`.
2. Install dependencies: `npm install`
3. Run database migration: `npm run db:migrate`
4. Start dev server: `npm run dev`
5. Run unit tests: `npm test`

### API Endpoints
- `GET /api/health` — Returns `{ roll_no, problem: 2, commit }`.
- `POST /api/estimate` — Validates workload JSON and returns `{ recommendation, costs, elasticity }`.
- `GET /api/scenarios` — Lists saved scenarios.
- `POST /api/scenarios` — Saves a scenario and returns `{ id }`.
- `GET /api/scenarios/[id]` — Fetches a saved scenario by ID.

Example `curl` for `POST /api/estimate`:
```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "users": 100,
    "traffic": [10,10,10,10,10,10,20,40,80,120,150,160,140,150,160,140,100,80,50,30,20,15,10,10],
    "storageGB": 50,
    "dataOutGB": 20,
    "needsOSControl": false,
    "dataOnCampus": false
  }'
```

## 7. Important Links
- **Live App**: `<VERCEL_APP_URL>`
- **GitHub Repository**: `<GITHUB_REPO_URL>`
- **Health Endpoint**: `<VERCEL_APP_URL>/api/health`

## 8. Declaration
I declare that this project was built for the college hackathon using only free-tier services and original/open-source code, and I can explain every file in the repository.
