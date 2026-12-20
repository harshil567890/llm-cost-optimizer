# Credex assignment checklist

This checklist covers all eight pages of the Round 1 Meterline brief. Release is the day the brief was shared. Submission closes six days later at 11:59 p.m. IST. The release date and submission form URL must come from the original invitation.

## Build acceptance

The six MVP features are implemented locally. Checkboxes below refer to the implementation. Live service behavior and deployed Lighthouse remain independent submission checks.

- [x] **Workload input.** Multiple editable lines with current provider/model, monthly requests, average input/output tokens, task, quality requirement, repeated input prefix percentage and 24-hour batchable percentage. Include OpenAI, Anthropic, Gemini, Mistral, DeepSeek and hosted open-weight models with flagship, mid-tier and smallest choices. Restore the form after reload.
- [x] **Plain-English intake.** Server-side structured LLM output validated in code. Show editable results and field-level inference flags before calculating. Keep a working manual fallback for disabled, failed, timed-out and invalid intake. Include full prompts and schema. Use deterministic code for all other logic.
- [x] **Cost engine.** Published current monthly cost, cheapest models that clear each task's quality requirement, real cache prices, batchable traffic, an explained easy-request routing split and a disclosed fictional 20% committed-capacity scenario. Apply changes to remaining eligible traffic without double-counting and explain the sequence. Cite every price and every tier placement.
- [x] **Results.** Current and optimized monthly spend, monthly and annual savings, line-by-line change and reason, top three qualifying models with costs, tiers and trade-offs, plus a chart for downgrade, caching, batch and routing. Surface Meterline and a call path above $1,000/mo savings. Below $50/mo or when already efficient, say so and offer price-drop signup.
- [x] **Lead capture.** Show results before asking for email. Optional company, role and LLM spend band. Persist in a real backend and send a transactional report link. Limit lead and LLM endpoints per IP, cap input lengths and cap LLM spend at $5/day or less. Document cap behavior.
- [x] **Public result.** Unique anonymous URL with models, volumes and savings. Exclude company and email. Generate Open Graph artwork showing savings and add Twitter/X card metadata.
- [ ] **Constraints.** Original responsive, accessible UI, no builders/templates, no private dependencies or closed-source libraries, and no client/repository secrets. Deployed mobile Lighthouse Performance ≥85, Accessibility ≥90 and Best Practices ≥90. Pricing/currentness checked during submission week. Justify stack, document consequential assumptions and retain meaningful Git history.

## Exact submission formats

Submit **one Google Form response** with a public GitHub repository URL containing the following files and a reachable live deployment URL. The supporting files are plain Markdown at the repository root except for the workflow.

| Exact path | Required content/format |
| --- | --- |
| `README.md` | 2–3 introductory sentences for the audience and product, 3+ screenshots, demo video link, install/run/deploy and environment variables, `Decisions` section with five explained trade-offs, deployed URL |
| `ARCHITECTURE.md` | Mermaid or ASCII system diagram, intake-to-report data flow, stack rationale, cost and latency bounds, changes for 10,000 reports/day |
| `BUILD_LOG.md` | Six real calendar-day entries. Heading `## Day 1 — YYYY-MM-DD` (increment through 6), then `**Hours worked:** X`, `**Shipped today:** ...`, `**Learned:** ...`, `**Stuck on:** ...`, `**Tomorrow:** ...`. A real day off still gets a dated entry with zero hours and a one-line reason |
| `RETRO.md` | Five answers of 150–400 words each. Hardest bug and investigation, reversed decision, failed prompt input and fix, AI-tool use and a caught mistake, and 1–10 self-ratings with a sentence each for discipline, code quality, design sense, problem-solving and product thinking |
| `TESTS.md` | Every automated test by filename, what it covers and how to run it. Minimum eight total, at least five engine tests including non-double-counting and two LLM validation tests |
| `.github/workflows/ci.yml` | Lint, type-check and tests on every push to `main`, latest commit with green checks |
| `PRICING_SOURCES.md` | Every engine rate grouped by provider, USD per million tokens, official pricing URL and `checked YYYY-MM-DD`, including cache read/write and batch where modeled |
| `MODEL_TIERS.md` | Task-specific tiers, placements tied to public evidence and notes identifying judgment |
| `PROMPTS.md` | Full prompts and output schema, rationale and actual attempts that did not work |
| `GTM.md` | 300–700 words. Exact job title/stage, trigger and searches, specific communities, first 100 users in 30 days without paid spend, a Meterline-only channel and week-one numbers |
| `UNIT_ECONOMICS.md` | 300–700 words. Contract and margin assumptions, CAC by GTM channel, required report/call/customer conversion math and path to $1M ARR in 18 months |
| `CUSTOMER_CONVERSATIONS.md` | Three real 10–15-minute calls, 150–300 words each. Name/initials, role, stage, approximate monthly spend, at least three direct quotes, surprise and product change |
| `LANDING_COPY.md` | Hero ≤10 words, subheadline ≤25 words, primary CTA, social proof (explicitly labeled if mocked) and five real FAQs including “Is my data stored?” and “How accurate is this?” |
| `METRICS.md` | 200–500 words. North Star and rationale, three inputs, first instrumentation, threshold for a change in direction |

- [ ] Five distinct commit dates inside the six-day assignment window. Prefer meaningful Conventional Commits. Use `git log --pretty=format:"%ad" --date=short` to audit dates.
- [ ] Three real customer conversations, personal retrospective and honest six-day log require candidate participation. Public repo, live deployment, hosted CI and Google Form submission are externally verified deliverables.
- Optional after MVP: live model spot-check, usage CSV import, automated price-change alerts, embeddable widget and launch post.

Evaluation weights are entrepreneurial thinking 25, engineering 15, thinking 15, programming 15, AI judgment 10, cost engine 10 and discipline 10.
