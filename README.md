# Tokenbill

Tokenbill helps engineers and founders estimate their monthly LLM bill and compare savings from model changes, prompt caching, batch processing and routing. Visitors can enter multiple workloads by hand or review AI-extracted fields, then share or email their report after seeing the results.

**Deployed URL** · [Tokenbill on Vercel](https://llm-cost-optimizer-dun.vercel.app)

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

For AI intake, public sharing and report email, copy `.env.example` to `.env.local`. Apply [the initial migration](supabase/migrations/202612200001_initial.sql) and then [the Gemini intake migration](supabase/migrations/202612200002_gemini_intake.sql) to a Supabase project using its SQL Editor or `supabase db push`. If the initial migration is already applied, run only the Gemini migration. Keep its Data API enabled for `public`.

| Variable | Used for |
| --- | --- |
| `SUPABASE_URL` | Project URL including `https://` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase `sb_secret_…` or legacy service-role key |
| `GEMINI_API_KEY` | Gemini intake key. Use a Google AI Studio Free Tier project to test without enabling billing. The app uses Gemini 3.5 Flash-Lite |
| `OPENAI_API_KEY` | Optional alternative intake key. When both keys are set, Gemini handles intake. Share one budget table among deployments using the same provider key |
| `RESEND_API_KEY` | Server-side transactional email key |
| `RESEND_FROM_EMAIL` | In local testing, `Tokenbill <onboarding@resend.dev>` sends to the email on your Resend account. A verified domain lets you use your own sender |
| `EMAIL_PROVIDER` | Use `brevo` for Brevo Free. Omit it or use `resend` for the original integration |
| `BREVO_API_KEY` | Server-only Brevo API key with access to Account Details and transactional email |
| `BREVO_FROM_EMAIL` | Bare sender address you verified in Brevo, such as your Gmail address |
| `APP_URL` | Canonical app origin used for email and social metadata. Use `http://localhost:3000` for local tests |
| `METERLINE_BOOKING_URL` | Optional HTTPS booking link for high-savings reports. Users can register call interest without it |
| `RATE_LIMIT_SALT` | Optional stable random salt for the IP buckets. Falls back to the server-side Supabase key |

To test with free plans, add the Supabase credentials and your existing `GEMINI_API_KEY` from a Free Tier project. Keep `OPENAI_API_KEY` blank. For email, use the Resend Free plan and its test sender, or leave both Resend variables blank and use the share link. [Google AI Studio billing](https://aistudio.google.com/docs/billing) · [Resend pricing](https://resend.com/pricing) · [Test sender restriction](https://vercel.com/academy/build-and-launch-with-ai/prepare-email)

### Brevo Free for report emails

1. Create a Brevo Free account. In **Settings → Senders, Domains, IPs → Senders**, add your own email address and verify it with Brevo's code. Brevo temporarily rewrites public-mailbox sender addresses for transactional delivery. If Brevo marks transactional sending inactive, request activation through Brevo support. [Sender verification](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email) · [Sender replacement](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders) · [Activation](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP)
2. Generate a Brevo API key with permission to read the account and send transactional email. In `.env`, set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL` and `APP_URL=http://127.0.0.1:3000`. Restart the dev server. [Brevo API keys](https://help.brevo.com/hc/en-us/articles/209467485-Create-and-manage-your-API-keys)
3. For Vercel, add those same variables under **Settings → Environment Variables** for Production, using the public HTTPS deployment origin as `APP_URL`. Include the Supabase variables and the Gemini Free Tier key if you use AI intake. Redeploy after changing the variables. Submit a report to a different inbox you control and check that the email opens the public report. [Sending emails from Vercel](https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel)

Brevo Free includes 300 sends per day. The app checks the account before every Brevo send and skips sending if it cannot confirm the Free email plan or finds no credits. Provider quota, activation and recipient delivery policies still apply. The share link remains available when email is unavailable. [Brevo Free limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) · [Brevo account API](https://developers.brevo.com/reference/get-account)

Run `npm run lint`, `npm run type-check`, `npm test` and `npm run build`. Serve the production build locally with `npm start`. Details and coverage are in [TESTS.md](TESTS.md).

### Deploy on Vercel

Import this repository as a Next.js project on Vercel and select Node 24. Set the environment variables above under Project Settings, using the production origin for `APP_URL`. Apply the migrations in order to the production Supabase project. Deploy and verify the manual and AI form, a public report in a signed-out browser, its `/card` image and a report email to an address you control. Run mobile Lighthouse against the deployed URL and record Performance ≥85, Accessibility ≥90 and Best Practices ≥90. Add the deployed URL and verify the `main` push has green CI before submitting. [Vercel Next.js documentation](https://vercel.com/docs/frameworks/full-stack/nextjs)

## Decisions

1. **Use an LLM for extraction.** Structured output helps with free-form descriptions while keeping prices and recommendations reproducible. The manual form remains available when intake fails.
2. **Use a dated, curated catalog.** Rates and quality evidence can be reviewed together. Updating it takes maintenance whenever endpoints or rates change.
3. **Compare mutually exclusive model plans.** Switching and routing remain separate alternatives. Batch is priced before cache, with separate traffic partitions to avoid overlapping discounts. This can understate savings where a vendor allows stacking.
4. **Create an anonymous snapshot on request.** Visitors can work locally without publishing their workloads. Share links preserve a result’s price context, so openings at a later date can still show an older estimate.
5. **Reserve cost before every call.** The full-context reserve is deliberately conservative and allows up to 10 Gemini or 20 OpenAI attempts on the shared UTC-day budget. Predictable spend takes precedence over availability of the optional intake mode.

## Submission status

The [public GitHub repository](https://github.com/harshil567890/llm-cost-optimizer) deploys to Vercel Hobby from `main`. Hosted checks covered Gemini intake, Supabase report storage, an anonymous share page and preview image, and a transactional email accepted by Resend for its test recipient. Resend's test sender restricts real inbox delivery to the account email. Google Form submission, real conversation notes, the personal retrospective and remaining dated work log entries are pending. Review the exact formats and calendar requirements in [REQUIREMENTS.md](REQUIREMENTS.md).
