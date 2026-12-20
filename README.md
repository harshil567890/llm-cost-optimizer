# Tokenbill

Tokenbill helps engineers and founders estimate their monthly LLM bill and compare savings from model changes, prompt caching, batch processing and routing. Visitors can enter multiple workloads by hand or review AI-extracted fields, then share or email their report after seeing the results.

**Deployed URL** · [Pending candidate deployment and verification]

**Demo** · [Watch the local manual estimate walkthrough](docs/demo.webm)

## Screenshots

| Calculator | Intake review (local fixture) |
| --- | --- |
| ![Calculator and labeled example report](docs/screenshots/calculator.png) | ![Editable workload form with inferred values marked](docs/screenshots/review.png) |
| **Desktop report** | **Mobile report** |
| ![Savings and cost breakdown on desktop](docs/screenshots/report.png) | ![Report headline and savings bars on mobile](docs/screenshots/mobile-report.png) |

Screenshots and video show running local builds. The intake screenshot uses a simulated provider response. The video shows the manual path and sample estimate. Add a reviewer-accessible hosted video URL if the submission form requires one.

## Quick start

Use Node 24 and npm. Run `npm ci` and `npm run dev`, then open [the calculator](http://localhost:3000). **Try this example** loads two sample workloads. Manual estimation works with an empty environment.

For AI intake, public sharing and report email, copy `.env.example` to `.env.local`. Apply [the migration](supabase/migrations/202612200001_initial.sql) to a Supabase project using its SQL Editor or `supabase db push`. Keep its Data API enabled for `public`. Supply the variables for the flows you want to exercise.

| Variable | Used for |
| --- | --- |
| `SUPABASE_URL` | Project URL including `https://` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase `sb_secret_…` or legacy service-role key |
| `OPENAI_API_KEY` | Dedicated, server-side standard-rate intake key. Share one budget table among all deployments that use this key |
| `RESEND_API_KEY` | Server-side transactional email key |
| `RESEND_FROM_EMAIL` | Sender address or `Name <address>` on a Resend-verified domain |
| `APP_URL` | Canonical app origin used for email and social metadata. Use `http://localhost:3000` for local tests |
| `METERLINE_BOOKING_URL` | Optional HTTPS booking link for high-savings reports. Users can register call interest without it |
| `RATE_LIMIT_SALT` | Optional stable random salt for the IP buckets. Falls back to the server-side Supabase key |

Run `npm run lint`, `npm run type-check`, `npm test` and `npm run build`. Serve the production build locally with `npm start`. Details and coverage are in [TESTS.md](TESTS.md).

### Deploy on Vercel

Import this repository as a Next.js project on Vercel and select Node 24. Set the environment variables above under Project Settings, using the production origin for `APP_URL`. Apply the migration once to the production Supabase project. Deploy and verify the manual and AI form, a public report in a signed-out browser, its `/card` image and a report email to an address you control. Run mobile Lighthouse against the deployed URL and record Performance ≥85, Accessibility ≥90 and Best Practices ≥90. Add the deployed URL and verify the `main` push has green CI before submitting. [Vercel Next.js documentation](https://vercel.com/docs/frameworks/full-stack/nextjs)

## Decisions

1. **Use an LLM for extraction.** Structured output helps with free-form descriptions while keeping prices and recommendations reproducible. The manual form remains available when intake fails.
2. **Use a dated, curated catalog.** Rates and quality evidence can be reviewed together. Updating it takes maintenance whenever endpoints or rates change.
3. **Compare mutually exclusive model plans.** Switching and routing remain separate alternatives. Batch is priced before cache, with separate traffic partitions to avoid overlapping discounts. This can understate savings where a vendor allows stacking.
4. **Create an anonymous snapshot on request.** Visitors can work locally without publishing their workloads. Share links preserve a result’s price context, so openings at a later date can still show an older estimate.
5. **Reserve cost before every call.** The full-context reserve is deliberately conservative and limits AI intake to 20 accepted attempts in a UTC day. Predictable spend takes precedence over availability of the optional intake mode.

## Submission status

The repository is local. The deployment, public GitHub URL, hosted CI checks, live-service smoke test and Google Form submission are pending. Complete the real conversation notes, personal retrospective and dated work log before submission. Review the exact formats and calendar requirements in [REQUIREMENTS.md](REQUIREMENTS.md).
