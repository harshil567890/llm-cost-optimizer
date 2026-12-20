# Automated tests

Run `npm ci` with Node 24. Run the full suite with `npm test`, or one file with `npm test -- tests/engine.test.ts` (replace the path as needed). No credentials are required. Production lint and types are checked with `npm run lint` and `npm run type-check`.

| File | Test coverage |
| --- | --- |
| `tests/engine.test.ts` | Computes independent input and output costs per million billable tokens |
| `tests/engine.test.ts` | Applies the correct long-context rate at the verified threshold |
| `tests/engine.test.ts` | Prices cache misses as writes and ignores ineligible short prefixes |
| `tests/engine.test.ts` | Prices only eligible batch traffic and excludes batch traffic from cache and commitment savings |
| `tests/engine.test.ts` | Proves the model, batch, cache and commitment savings reconcile to the expected cost without double-counting and that the chosen downgrade contributes nothing to routing |
| `tests/engine.test.ts` | Routes a screened 25% subset, preserves the other 75% on the current model and excludes frontier-only workloads |
| `tests/engine.test.ts` | Filters by tier and token limits, and orders the three lowest-cost options |
| `tests/engine.test.ts` | Reports zero savings for an efficient workload and annualizes combined savings |
| `tests/engine.test.ts` | Checks six provider categories, model identifiers and provider size coverage |
| `tests/intake.test.ts` | Accepts partial structured output, preserving editable blanks and inference flags |
| `tests/intake.test.ts` | Rejects invalid JSON, refusal and truncation |
| `tests/intake.test.ts` | Rejects hallucinated models, extra fields, invalid numeric values and invalid or duplicate inference flags |
| `tests/intake.test.ts` | Requires reviewed fields and enforces context limits before calculation |
| `tests/storage.test.ts` | Executes the actual migration in PGlite and checks independent Postgres rate-limit scopes and hashes |
| `tests/storage.test.ts` | Checks the shared $4.80 UTC daily reservation cap against the actual migration |
| `tests/storage.test.ts` | Checks the anonymous database role cannot read reports, leads or invoke the budget function |
| `tests/routes.test.ts` | Confirms an exhausted budget returns 429 before any provider request |
| `tests/routes.test.ts` | Checks one bounded structured LLM request and returns validated workload fields |
| `tests/routes.test.ts` | Checks server-side recalculation and anonymous report persistence request |
| `tests/routes.test.ts` | Checks private contact persistence and the idempotent Resend payload against local HTTP fixtures |
| `tests/routes.test.ts` | Checks Open Graph and Twitter metadata and renders the anonymous report PNG at 1200×630 |

The GitHub Actions job in `.github/workflows/ci.yml` runs the same lint, type-check and test commands on pushes to `main` and on pull requests into `main`.

## Browser verification

Local Chromium checks exercised draft reload, adding and removing lines, missing-AI fallback, a simulated structured response, editing inferred fields, desktop and mobile results, focus at the new report heading, share fallback without storage and a missing report card. The screenshot and demo artifacts are linked from [README.md](README.md). Provider calls in the route suite use local test fixtures and the SQL suite runs the actual migration in embedded Postgres. A configured Vercel/Supabase/Resend smoke test is pending.

On 2026-12-20, lint, type-check, all 21 tests and the Next.js production build passed locally. Lighthouse 13.9.1 in mobile mode tested `/` on two local production builds. Performance was 90, 90 and 95 before the final mobile report table and focus adjustments. The final build scored 65, 70 and 70, with higher measured total blocking time. Accessibility and Best Practices scored 100 on every run. The final local Performance runs fell below 85. Deployed Lighthouse measurements are pending.
