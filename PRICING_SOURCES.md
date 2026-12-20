# Pricing sources

All figures are USD per 1M billable text tokens. `Input / output` means on-demand list pricing. Batch entries show uncached input / output. Cache entries show write or miss / read. The engine uses one checked price snapshot and excludes taxes, promotional rates, enterprise terms, provider tools, storage and regional premiums. All links below were checked **2026-12-20**.

## OpenAI

- GPT-6.3 Astra: input $8 / output $40, cache $10 / $0.40, batch $4 / $20 — [OpenAI pricing](https://developers.openai.com/api/docs/pricing) — checked 2026-12-20.
- GPT-6.2 Sol: input $2 / output $10, cache $2.50 / $0.10, batch $1 / $5 — [OpenAI pricing](https://developers.openai.com/api/docs/pricing) — checked 2026-12-20.
- GPT-6 Luna: input $0.10 / output $0.50, cache $0.125 / $0.01, batch $0.05 / $0.25 — [OpenAI pricing](https://developers.openai.com/api/docs/pricing) — checked 2026-12-20.
- Above 272,000 prompt tokens, Astra's full request is input $16 / output $60, cache $20 / $0.80 and batch $8 / $30. Sol is $4 / $15, cache $5 / $0.20 and batch $2 / $7.50. Luna is $0.20 / $0.75, cache $0.25 / $0.02 and batch $0.10 / $0.375 — [OpenAI short and long rates](https://developers.openai.com/api/docs/pricing?context-length=short&latest-pricing-expanded=true) — checked 2026-12-20.
- Cache uses the 30-minute write rate. Minimum cacheable prefix is 1,024 visible tokens and implicit billing rounds down to 128-token blocks. Batch uses the provider’s 50%-of-standard rates — [OpenAI cache guide](https://developers.openai.com/api/docs/guides/prompt-caching) · [Astra pricing detail](https://developers.openai.com/api/docs/models/gpt-6.3-astra) — checked 2026-12-20.

## Anthropic

- Claude Fable 5.2: input $8 / output $40, cache $10 / $0.20, batch $4 / $20 — [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-20.
- Claude Opus 5.5: input $4 / output $20, cache $5 / $0.20, batch $2 / $10 — [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-20.
- Claude Sonnet 5.5: input $2 / output $10, cache $2.50 / $0.10, batch $1 / $5 — [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-20.
- Claude Haiku 5.5: input $0.10 / output $0.50, cache $0.125 / $0.01, batch $0.05 / $0.25. Above 100,000 prompt tokens, input $0.50 / output $2.50, cache $0.625 / $0.05, batch $0.25 / $1.25 — [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-20.
- Uses 5-minute writes and a 512-token minimum. Anthropic can stack cache and batch rates in production. This version prices distinct traffic partitions to give a conservative, consistent comparison — [Claude prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — checked 2026-12-20.

## Google Gemini

- Gemini Carbon: input $4 / output $20, cache $4 / $0.20, batch $2 / $10 — [Gemini Carbon pricing](https://aistudio.google.com/docs/pricing#gemini-4-carbon) — checked 2026-12-20.
- Gemini Neon: input $3 / output $15, cache $3 / $0.15, batch $1.50 / $7.50 — [Gemini Neon pricing](https://aistudio.google.com/docs/pricing#gemini-4-neon) — checked 2026-12-20.
- Gemini Hydrogen: input $1.50 / output $7.50, cache $1.50 / $0.075, batch $0.75 / $3.75 — [Gemini Hydrogen pricing](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) — checked 2026-12-20.
- Implicit caching, 4,096-token minimum and no storage fee. This snapshot uses the write rates in effect at check time. Google documents a **January 12, 2027** write-rate increase to 1.25× for Gemini 4, so refresh the catalog before using it after that change — [Gemini caching](https://aistudio.google.com/docs/caching) — checked 2026-12-20.
- Gemini 3.5 Flash-Lite is used for intake only. Google lists free input and output on Free Tier and paid standard rates of $0.30 input / $2.50 output (including thinking). The daily intake guard reserves at the paid rates to preserve its ceiling regardless of tier — [Gemini 3.5 Flash-Lite pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) — checked 2026-12-20.

## Mistral

- Mistral Large 4: input $0.70 / output $2.10, cache $0.70 / $0.07, batch $0.35 / $1.05 — [Mistral pricing](https://docs.mistral.ai/inference/pricing) — checked 2026-12-20.
- Mistral Small 4: input $0.15 / output $0.60, batch $0.075 / $0.30 — [Mistral pricing](https://docs.mistral.ai/inference/pricing) — checked 2026-12-20.
- Ministral 3 3B: input $0.10 / output $0.10, batch $0.05 / $0.05 — [Mistral pricing](https://docs.mistral.ai/inference/pricing) — checked 2026-12-20.
- Batch discounts 50%. A missing listed cache rate leaves that lever off. Large 4 cache is keyed and operates in 64-token blocks — [Batch processing](https://docs.mistral.ai/inference/batch-processing) · [Prompt caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) — checked 2026-12-20.

## DeepSeek

- DeepSeek V4 Pro (`deepseek-v4-pro`): peak miss/input $1.32 / output $3.96, cache $1.32 / $0.044 — [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing/) — checked 2026-12-20.
- DeepSeek V4.1 Flash (`deepseek-flash`, snapshot 1214): peak miss/input $0.30 / output $1.20, cache $0.30 / $0.006 — [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing/) — checked 2026-12-20.
- DeepSeek V3.2 on DeepInfra: input $0.26 / output $0.38, cache $0.26 / $0.13, batch standard less 20% ($0.208 / $0.304) — [DeepInfra model prices](https://deepinfra.com/deepseek-ai/DeepSeek-V3.2) · [DeepInfra Batch API](https://deepinfra.com/blog/batch-api) — checked 2026-12-20.
- The two direct endpoints use peak pricing throughout because the workload form has no UTC schedule. Their caching uses 64-token blocks. No direct DeepSeek batch rate is modeled. The separately hosted V3.2 uses a conservative app cache floor of 1,024 tokens — [DeepSeek caching](https://api-docs.deepseek.com/guides/kv_cache/) · [DeepInfra catalog](https://deepinfra.com/pricing) — checked 2026-12-20.

## Groq-hosted open weights

- GPT-OSS 120B: input $0.33 / output $0.71, cache $0.33 / $0.17, batch $0.165 / $0.355 — [Groq model prices](https://console.groq.com/docs/model/openai/gpt-oss-120b) — checked 2026-12-20.
- Qwen 3.8 27B: input $0.80 / output $4.00, preview. No published cache or eligible batch rate modeled — [Groq model prices](https://console.groq.com/docs/model/qwen/qwen3.8-27b) — checked 2026-12-20.
- GPT-OSS 20B: input $0.17 / output $0.36, cache $0.17 / $0.09, batch $0.085 / $0.18 — [Groq model prices](https://console.groq.com/docs/model/openai/gpt-oss-20b) — checked 2026-12-20.
- Batch is 50% of synchronous pricing and does not stack with caching. Groq documents a 128–1,024-token model-specific minimum, so the engine uses 1,024 conservatively for both GPT-OSS models — [Groq Batch API](https://console.groq.com/docs/batch) · [Groq caching](https://console.groq.com/docs/prompt-caching) — checked 2026-12-20.

## Meterline assumption

The brief gives a hypothetical 20% capacity discount. Apply it to remaining eligible synchronous list-priced input/output tokens and exclude batch and cache-priced prefix tokens. This scenario is reported separately from headline savings.
