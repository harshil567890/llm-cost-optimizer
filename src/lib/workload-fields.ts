import type { Draft, ExtractedLine, WorkloadLine } from './workload';

export const tasks = {
  chat: 'Chat',
  classification: 'Classification / extraction',
  summarization: 'Summarization',
  code: 'Code generation',
  rag: 'RAG / Q&A',
  agentic: 'Agentic / multi-step',
} as const;

export const qualities = {
  frontier: 'Must stay frontier',
  balanced: 'Good enough is fine',
  economical: 'Cheapest that works',
} as const;

export type Task = keyof typeof tasks;
export const MAX_LINES = 8;
export const MAX_DESCRIPTION = 2400;

export function modelFits(model: { context: number; maxInput?: number; maxOutput: number }, input: number, output: number) {
  return input <= (model.maxInput ?? model.context) && output <= model.maxOutput && input + output <= model.context;
}

export const emptyDraft: Draft = {
  modelId: '', requests: '', inputTokens: '', outputTokens: '', task: 'chat', quality: 'balanced',
  prefixPercent: '0', batchPercent: '0', inferred: [],
};

export function toDraft(line: WorkloadLine | ExtractedLine): Draft {
  return {
    modelId: line.modelId ?? '', requests: String(line.requests ?? ''), inputTokens: String(line.inputTokens ?? ''),
    outputTokens: String(line.outputTokens ?? ''), task: line.task ?? '', quality: line.quality ?? '',
    prefixPercent: String(line.prefixPercent ?? ''), batchPercent: String(line.batchPercent ?? ''),
    inferred: 'inferred' in line ? line.inferred : [],
  };
}

export function readDraft(line: Draft) {
  const number = (value: string) => value.trim() ? Number(value) : undefined;
  const { modelId, task, quality, requests, inputTokens, outputTokens, prefixPercent, batchPercent } = line;
  return { modelId, task, quality, requests: number(requests), inputTokens: number(inputTokens),
    outputTokens: number(outputTokens), prefixPercent: number(prefixPercent), batchPercent: number(batchPercent) };
}
