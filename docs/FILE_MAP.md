# CloudWise File Map (Viva Prep)

- **`src/config.ts`**: Holds all system constants (`targetUtilisation`, `minInstances`, `hoursPerMonth`, `daysPerMonth`), the complete rate card for IaaS, Reserved IaaS, PaaS, SaaS, On-Premise, storage, and transfer, plus the `instancesNeededForHour` helper.
- **`src/lib/engine.ts`**: Contains pure functions for computing hourly instance counts (`instancesNeeded`), 30-day monthly costs across all five models (`calculateMonthlyCosts`), and the 24-hour elasticity simulation including waste percentage, money saved, and 1-hour scale-up delay SLA breach hours (`simulateElasticity`).
- **`src/lib/engine.test.ts`**: Vitest unit tests that verify `instancesNeeded`, `calculateMonthlyCosts`, and `simulateElasticity` against a 24-hour sample traffic curve with hand-calculated expected values.
- **`src/lib/recommend.ts`**: Stores the single source of truth `RECOMMENDATION_RULES` array and implements `recommendModels`, which selects one service model (`IaaS`, `PaaS`, or `SaaS`), one deployment model (`public`, `private`, `hybrid`, or `community`), and builds a human-readable reason from the inputs.
- **`src/lib/db.ts`**: Exports `getSql()`, a stateless helper that creates a Neon Postgres client from the `DATABASE_URL` environment variable and throws a clear error if it is missing.
- **`scripts/migrate.mjs`**: Standalone Node.js migration script that connects to Neon Postgres using `DATABASE_URL` and creates the `scenarios` table if it does not already exist.
- **`src/app/api/health/route.ts`**: `GET /api/health` endpoint returning `roll_no` from `ROLL_NO`, `problem: 2`, and the first 7 characters of `VERCEL_GIT_COMMIT_SHA`.
- **`src/app/api/estimate/route.ts`**: `POST /api/estimate` endpoint that validates the workload JSON (ensuring 24 non-negative traffic numbers and valid fields) and returns the recommendation, monthly cost breakdown, and elasticity simulation.
- **`src/app/api/scenarios/route.ts`**: `GET /api/scenarios` lists the latest 50 saved scenarios from Neon Postgres, and `POST /api/scenarios` inserts a new scenario with a non-guessable `crypto.randomUUID()` ID.
- **`src/app/api/scenarios/[id]/route.ts`**: `GET /api/scenarios/[id]` fetches a single saved scenario by its UUID from Neon Postgres, returning `404` if not found.
- **`src/components/Navbar.tsx`**: Shared top navigation bar with links to Home (`/`), Estimate (`/estimate`), How we decide (`/how-we-decide`), and Scenarios (`/scenarios`).
- **`src/app/layout.tsx`**: Root Next.js App Router layout that applies global styles, metadata, and wraps every page with `Navbar`.
- **`src/app/estimate/page.tsx`**: Interactive estimator form with template buttons ("College ERP" and "Food delivery"), 24 hourly traffic inputs, inline validation, a "Save scenario" action, recommendation card, 5-option cost table, and Recharts elasticity chart.
- **`src/app/how-we-decide/page.tsx`**: Renders `RECOMMENDATION_RULES` directly from `src/lib/recommend.ts` into tables so the documentation never drifts from the code.
- **`src/app/scenarios/page.tsx`**: Lists saved scenarios from `/api/scenarios` and lets the user check any two scenarios to open `/compare?a=ID&b=ID`.
- **`src/app/scenario/[id]/page.tsx`**: Server-rendered detail page for a single saved scenario, displaying its recommendation, 5-option cost breakdown, and elasticity summary.
- **`src/app/compare/page.tsx`**: Server-rendered side-by-side comparison page for two scenario IDs (`?a=ID&b=ID`), highlighting any metrics that differ between them.
