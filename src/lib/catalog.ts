import type { Task } from './workload-fields';

export const catalogDate = '2026-12-20';
export const providers = {
  openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Groq · Open weights',
} as const;

export type Provider = keyof typeof providers;
export type Tier = 1 | 2 | 3;
export type Rate = {
  input: number;
  output: number;
  batch?: readonly [input: number, output: number];
  cache?: { read: number; write: number; min: number; step?: number };
};

export type Model = {
  id: string;
  name: string;
  provider: Provider;
  slot: 'Flagship' | 'Mid-tier' | 'Smallest';
  context: number;
  maxInput?: number;
  maxOutput: number;
  rate: Rate;
  long?: { above: number; rate: Rate };
  tiers: Record<Task, Tier>;
  note: string;
  source: string;
  evidence: string;
};

const openAI = 'https://developers.openai.com/api/docs/pricing';
const openAITiers = 'https://developers.openai.com/api/docs/guides/model-selection';
const anthropic = 'https://platform.claude.com/docs/en/about-claude/pricing';
const gemini = 'https://aistudio.google.com/docs';
const mistral = 'https://docs.mistral.ai/inference/pricing';
const deepseek = 'https://api-docs.deepseek.com/quick_start/pricing/';
const groq = 'https://console.groq.com/docs/model';

function taskTiers(chat: Tier, classification: Tier, summarization: Tier, code: Tier, rag: Tier, agentic: Tier): Record<Task, Tier> {
  return { chat, classification, summarization, code, rag, agentic };
}

function rate(input: number, output: number, batch?: Rate['batch'], cache?: Rate['cache']): Rate {
  return { input, output, batch, cache };
}

export const catalog: readonly Model[] = [
  {
    id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra', provider: 'openai', slot: 'Flagship', context: 1_050_000, maxInput: 922_000, maxOutput: 128_000,
    rate: rate(8, 40, [4, 20], { read: 0.4, write: 10, min: 1024, step: 128 }),
    long: { above: 272_000, rate: rate(16, 60, [8, 30], { read: 0.8, write: 20, min: 1024, step: 128 }) },
    tiers: taskTiers(3, 3, 3, 3, 3, 3), note: 'Strong fit for complex reasoning; expensive for repetitive work.', source: openAI, evidence: openAITiers,
  },
  {
    id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol', provider: 'openai', slot: 'Mid-tier', context: 1_050_000, maxInput: 922_000, maxOutput: 128_000,
    rate: rate(2, 10, [1, 5], { read: 0.1, write: 2.5, min: 1024, step: 128 }),
    long: { above: 272_000, rate: rate(4, 15, [2, 7.5], { read: 0.2, write: 5, min: 1024, step: 128 }) },
    tiers: taskTiers(2, 3, 3, 2, 2, 2), note: 'Built for everyday workflows; evaluate the hardest edge cases.', source: openAI, evidence: openAITiers,
  },
  {
    id: 'gpt-6-luna', name: 'GPT-6 Luna', provider: 'openai', slot: 'Smallest', context: 1_050_000, maxInput: 922_000, maxOutput: 128_000,
    rate: rate(0.1, 0.5, [0.05, 0.25], { read: 0.01, write: 0.125, min: 1024, step: 128 }),
    long: { above: 272_000, rate: rate(0.2, 0.75, [0.1, 0.375], { read: 0.02, write: 0.25, min: 1024, step: 128 }) },
    tiers: taskTiers(1, 2, 2, 1, 1, 1), note: 'Cheap for bounded extraction, triage and narrow edits.', source: openAI, evidence: openAITiers,
  },
  {
    id: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'anthropic', slot: 'Flagship', context: 1_000_000, maxOutput: 128_000,
    rate: rate(8, 40, [4, 20], { read: 0.2, write: 10, min: 512 }),
    tiers: taskTiers(3, 3, 3, 3, 3, 3), note: 'Designed for demanding reasoning and long-horizon agents; high token cost.',
    source: anthropic, evidence: 'https://platform.claude.com/docs/en/models/overview',
  },
  {
    id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'anthropic', slot: 'Flagship', context: 1_000_000, maxOutput: 128_000,
    rate: rate(4, 20, [2, 10], { read: 0.2, write: 5, min: 512 }),
    tiers: taskTiers(3, 3, 3, 3, 3, 3), note: 'Strong coding and knowledge work; output costs more than Sonnet.',
    source: anthropic, evidence: 'https://www.anthropic.com/claude-opus-5-5',
  },
  {
    id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'anthropic', slot: 'Mid-tier', context: 1_000_000, maxOutput: 128_000,
    rate: rate(2, 10, [1, 5], { read: 0.1, write: 2.5, min: 512 }),
    tiers: taskTiers(2, 3, 3, 2, 2, 2), note: 'Versatile for well-scoped coding and documents; test long workflows.',
    source: anthropic, evidence: 'https://www.anthropic.com/claude-sonnet-5-5',
  },
  {
    id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'anthropic', slot: 'Smallest', context: 1_000_000, maxOutput: 128_000,
    rate: rate(0.1, 0.5, [0.05, 0.25], { read: 0.01, write: 0.125, min: 512 }),
    long: { above: 100_000, rate: rate(0.5, 2.5, [0.25, 1.25], { read: 0.05, write: 0.625, min: 512 }) },
    tiers: taskTiers(2, 2, 2, 1, 1, 1), note: 'Fast for support, summaries and classification; long prompts change its pricing.',
    source: anthropic, evidence: 'https://www.anthropic.com/claude-haiku-5-5',
  },
  {
    id: 'gemini-4-carbon', name: 'Gemini Carbon', provider: 'google', slot: 'Flagship', context: 1_048_576, maxOutput: 65_536,
    rate: rate(4, 20, [2, 10], { read: 0.2, write: 4, min: 4096 }),
    tiers: taskTiers(3, 3, 3, 3, 3, 3), note: 'Strongest Gemini for complex work; caching needs a long shared prefix.',
    source: `${gemini}/pricing#gemini-4-carbon`, evidence: `${gemini}/models/gemini-4-carbon`,
  },
  {
    id: 'gemini-4-neon', name: 'Gemini Neon', provider: 'google', slot: 'Mid-tier', context: 1_048_576, maxOutput: 65_536,
    rate: rate(3, 15, [1.5, 7.5], { read: 0.15, write: 3, min: 4096 }),
    tiers: taskTiers(2, 3, 3, 3, 2, 2), note: 'Fast complex coding; still costly for simple high-volume requests.',
    source: `${gemini}/pricing#gemini-4-neon`, evidence: `${gemini}/models/gemini-4-neon`,
  },
  {
    id: 'gemini-4-hydrogen', name: 'Gemini Hydrogen', provider: 'google', slot: 'Smallest', context: 1_048_576, maxOutput: 65_536,
    rate: rate(1.5, 7.5, [0.75, 3.75], { read: 0.075, write: 1.5, min: 4096 }),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Cheapest Gemini 4 tier here; evaluate complex multi-step accuracy.',
    source: `${gemini}/pricing#gemini-4-hydrogen`, evidence: `${gemini}/models/gemini-4-hydrogen`,
  },
  {
    id: 'mistral-large-4-0', name: 'Mistral Large 4', provider: 'mistral', slot: 'Flagship', context: 1_000_000, maxOutput: 64_000,
    rate: rate(0.7, 2.1, [0.35, 1.05], { read: 0.07, write: 0.7, min: 64, step: 64 }),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Flagship open-weight model; verify task-specific quality before swapping providers.',
    source: mistral, evidence: 'https://docs.mistral.ai/models/mistral-large-4-0',
  },
  {
    id: 'mistral-small-2603', name: 'Mistral Small 4', provider: 'mistral', slot: 'Mid-tier', context: 256_000, maxOutput: 32_000,
    rate: rate(0.15, 0.6, [0.075, 0.3]),
    tiers: taskTiers(2, 2, 2, 2, 1, 1), note: 'Affordable generalist and coding option; no listed cache rate.',
    source: mistral, evidence: 'https://docs.mistral.ai/models/mistral-small-4-0-26-03',
  },
  {
    id: 'ministral-3b-2512', name: 'Ministral 3 3B', provider: 'mistral', slot: 'Smallest', context: 256_000, maxOutput: 32_000,
    rate: rate(0.1, 0.1, [0.05, 0.05]),
    tiers: taskTiers(1, 1, 1, 1, 1, 1), note: 'Compact and cheap; use with narrow prompts and check failures carefully.',
    source: mistral, evidence: 'https://docs.mistral.ai/models/ministral-3-3b-25-12',
  },
  {
    id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', provider: 'deepseek', slot: 'Flagship', context: 1_048_576, maxOutput: 393_216,
    rate: rate(1.32, 3.96, undefined, { read: 0.044, write: 1.32, min: 64, step: 64 }),
    tiers: taskTiers(2, 2, 2, 3, 2, 3), note: 'Flagship reasoning and coding; estimate uses DeepSeek peak rates.',
    source: deepseek, evidence: 'https://api-docs.deepseek.com/updates/',
  },
  {
    id: 'deepinfra-deepseek-v3.2', name: 'DeepSeek V3.2 · DeepInfra', provider: 'deepseek', slot: 'Mid-tier', context: 163_840, maxOutput: 32_000,
    rate: rate(0.26, 0.38, [0.208, 0.304], { read: 0.13, write: 0.26, min: 1024 }),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Previous-generation checkpoint on DeepInfra; shorter context and a separate host.',
    source: 'https://deepinfra.com/deepseek-ai/DeepSeek-V3.2', evidence: 'https://deepinfra.com/deepseek-ai/DeepSeek-V3.2',
  },
  {
    id: 'deepseek-flash', name: 'DeepSeek V4.1 Flash', provider: 'deepseek', slot: 'Smallest', context: 1_048_576, maxOutput: 393_216,
    rate: rate(0.3, 1.2, undefined, { read: 0.006, write: 0.3, min: 64, step: 64 }),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Smaller native DeepSeek endpoint; peak pricing is used for the estimate.',
    source: deepseek, evidence: 'https://api-docs.deepseek.com/updates/',
  },
  {
    id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B', provider: 'groq', slot: 'Flagship', context: 131_072, maxOutput: 65_536,
    rate: rate(0.33, 0.71, [0.165, 0.355], { read: 0.17, write: 0.33, min: 1024 }),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Open-weight reasoning and tool use; shorter context than many closed alternatives.',
    source: `${groq}/openai/gpt-oss-120b`, evidence: `${groq}/openai/gpt-oss-120b`,
  },
  {
    id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B', provider: 'groq', slot: 'Mid-tier', context: 131_072, maxOutput: 16_384,
    rate: rate(0.8, 4),
    tiers: taskTiers(2, 2, 2, 2, 2, 2), note: 'Strong open-weight coding candidate; Groq preview with a shorter output limit.',
    source: `${groq}/qwen/qwen3.8-27b`, evidence: `${groq}/qwen/qwen3.8-27b`,
  },
  {
    id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B', provider: 'groq', slot: 'Smallest', context: 131_072, maxOutput: 65_536,
    rate: rate(0.17, 0.36, [0.085, 0.18], { read: 0.09, write: 0.17, min: 1024 }),
    tiers: taskTiers(1, 2, 2, 1, 1, 1), note: 'Low-cost for bounded, structured text; test complex instructions and code.',
    source: `${groq}/openai/gpt-oss-20b`, evidence: `${groq}/openai/gpt-oss-20b`,
  },
];

export const modelIds = catalog.map((model) => model.id);
export const modelsById = new Map(catalog.map((model) => [model.id, model]));
