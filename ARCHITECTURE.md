# Architecture

```mermaid
flowchart TD
    A[Browser workload editor] --> B[Typed manual form and local draft]
    A --> C[Next.js intake API]
    C --> G[Supabase Postgres rate limit and budget RPCs]
    G -->|admitted| D[Gemini or OpenAI with JSON Schema]
    D --> E[Zod checks]
    E -->|review and edit| B
    C -->|failure or cap| B
    B --> F[Deterministic cost engine]
    F -->|results first| H[Report and comparisons]
    H -->|explicit share or email| I[Next.js report API recomputes snapshot]
    I --> J[(Anonymous reports)]
    J --> K[Public report and OG image]
    H --> L[Next.js lead API]
    L --> M[(Private leads)]
    L --> N[Resend or Brevo transactional report link]
```

## Data flow

Visitors can use the typed editor immediately. The browser stores structured draft fields and review flags in local storage. It does not store the description. When submitted for AI intake, the description is sent once to the configured provider with a structured response contract. A configured Gemini key takes precedence over an OpenAI key. Quota or provider errors return to manual entry without a second provider call. Zod checks shape, ranges, current catalog IDs and inference flags. Nulls become blank fields. Users review the model’s work and can edit any value before calculating.

The same pure TypeScript engine runs in the browser for immediate costs and in the report API when the user creates a share link. The API accepts only structured workload inputs and saves its own immutable result, including the catalog date and model labels. Public report and card routes fetch that snapshot by a random UUID. Contact and company fields live in a separate service-only table. Public URLs are unlisted by design but accessible to anyone who has the link. Multiple successful copies reuse the link for the current result. Values edited after calculation lead to a new report on the next share. Lead submissions are unique by report, email and intent. Resend retries within its 24-hour idempotency window use the same key. A persistent acceptance timestamp suppresses duplicate sends after that window when Resend accepted the message and the database update succeeded.

Brevo is an optional alternative configured with `EMAIL_PROVIDER=brevo`. The server verifies the Free email plan and checks available credits before each send. It uses the lead UUID as Brevo's idempotency key and records provider acceptance on the same lead. The account check and send share a 6.5-second timeout. [Brevo account API](https://developers.brevo.com/reference/get-account) · [Brevo idempotency](https://developers.brevo.com/docs/heterogenous-versions-batch-emails)

## Stack choices

Next.js App Router puts React screens, Vercel functions and image generation in one project. The landing page can prerender, while public snapshots are server-rendered with social metadata. TypeScript and shared Zod definitions reduce drift between form, intake and server. A blank calculator loads the validator on interaction. Tailwind handles layout and utility styles, with project CSS for design tokens and components. CSS charts and system fonts avoid runtime font and chart payloads. Supabase Postgres offers a transactional counter and real persistence. The service key stays behind server routes, with RLS and grants blocking access by anonymous Data API clients. Resend handles transactional delivery with an idempotency header. Gemini or OpenAI structured output handles extraction. Task tiers and costs come from the catalog and engine. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api) · [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Gemini structured output](https://aistudio.google.com/docs/structured-output) · [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

## Bounds and behavior at the cap

- Body ceilings are 16 KiB for intake, 10 KiB for share and 4 KiB for leads. Intake is 12–2,400 characters. Workloads contain 1–8 lines, each up to 100 million monthly requests and the selected model’s supported token bounds. Lead text and email have separate field limits.
- Fixed UTC-hour IP buckets in Postgres admit 8 intake attempts, 5 lead attempts and 20 share attempts per endpoint. Vercel supplies the trusted client IP. Development and unrecognized IPs share a bucket. The database stores a salted hash. PostgreSQL conditional upserts prevent racing requests from overspending the counters. [Vercel request headers](https://vercel.com/docs/headers/request-headers)
- Each admitted intake sends one text request, with zero tools, one candidate, at most 2,200 requested completion tokens, a 12-second timeout and no retry. Gemini uses `gemini-3.5-flash-lite` at its minimum thinking level. Google lists free input and output on Free Tier. The paid text prices of $0.30/M input and $2.50/M output imply at most $0.478413 when reserving for the full documented 1,048,576 input and 65,536 output token limits. Each Gemini call reserves **$0.48**. OpenAI uses `gpt-6-luna` with reasoning off. Its full 1.05M context and the $0.20/M input and $0.75/M output rates give a $0.21165 bound at 2,200 completion tokens. Each OpenAI call reserves **$0.24**. [Gemini model limits](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Gemini API prices](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) · [OpenAI Luna model](https://developers.openai.com/api/docs/models/gpt-6-luna) · [OpenAI API prices](https://developers.openai.com/api/docs/pricing)
- Both providers share an atomic **$4.80 UTC-day budget**, enough for 10 Gemini attempts, 20 OpenAI attempts, or a mix. It takes no new reservations after 23:55 UTC. Failed or timed-out calls retain their reservation. Point deployments sharing a provider key at the same budget table. Recheck fixed model prices and limits when refreshing the catalog.
- Exhaustion returns HTTP 429 and offers the manual form until midnight UTC. A missing credential, schema error, timeout, unavailable budget or failed validation leaves the editor and calculator usable. Missing report storage disables share and save without taking the estimate away. Missing Resend settings allow consent and report storage when Supabase works and display the email limitation.

## What changes at 10,000 reports per day

Leave manual analysis client-side and count AI attempts separately. Raise intake capacity only after measuring safe-input token bounds, real charges, fallback rates and queue depth. Meter a separate authorized service before changing the $5 ceiling. Move email delivery to an outbox with a worker, retries and a stable provider key. Add error and worker delivery metrics without raw workload descriptions or contact details. Expire IP buckets on a schedule, define retention for reports and leads, and use immutable report snapshots for CDN-cached social cards. Co-locate server routes and Postgres, then measure database wait time before moving the IP limit to a distributed edge counter. Keep the spend decision transactional.
