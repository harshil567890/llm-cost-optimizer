import { describe, expect, it } from 'vitest';
import { parseCompletion, parseGeminiCompletion } from '../src/lib/intake';
import { intakeSchema, reportInputSchema } from '../src/lib/workload';
import { toDraft } from '../src/lib/workload-fields';

const extracted = {
  modelId: 'gpt-6.3-astra', requests: 40_000, inputTokens: 1_500, outputTokens: null,
  task: 'chat', quality: null, prefixPercent: null, batchPercent: 0, inferred: ['inputTokens'],
};

describe('LLM output validation', () => {
  it('accepts a partial workload, preserves flags and leaves unknown values editable', () => {
    const content = JSON.stringify({ lines: [extracted] });
    const result = parseCompletion({ choices: [{ finish_reason: 'stop', message: { content, refusal: null } }] });
    expect(toDraft(result.lines[0])).toMatchObject({ inputTokens: '1500', outputTokens: '', inferred: ['inputTokens'] });
  });

  it('rejects invalid JSON, refusals and truncated output', () => {
    expect(() => parseCompletion({ choices: [{ finish_reason: 'stop', message: { content: '{' } }] })).toThrow();
    expect(() => parseCompletion({ choices: [{ finish_reason: 'length', message: { content: '{}' } }] })).toThrow();
    expect(() => parseCompletion({ choices: [{ finish_reason: 'stop', message: { refusal: 'No' } }] })).toThrow();
  });

  it('validates Gemini text parts and rejects blocked, truncated or invalid output', () => {
    const lines = JSON.stringify({ lines: [extracted] });
    const parts = [{ text: 'Internal thought', thought: true }, { text: lines }];
    expect(parseGeminiCompletion({ candidates: [{ finishReason: 'STOP', content: { parts } }] }).lines).toEqual([extracted]);
    expect(() => parseGeminiCompletion({ promptFeedback: { blockReason: 'SAFETY' } })).toThrow();
    expect(() => parseGeminiCompletion({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts } }] })).toThrow();
    expect(() => parseGeminiCompletion({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{}' }] } }] })).toThrow();
  });

  it('rejects unknown models, extra PII fields, bad ranges and invalid inference flags', () => {
    for (const change of [{ modelId: 'made-up' }, { company: 'Unexpected' }, { prefixPercent: 101 },
      { requests: -200 }, { inferred: ['quality'] }, { inferred: ['inputTokens', 'inputTokens'] }]) {
      expect(intakeSchema.safeParse({ lines: [{ ...extracted, ...change }] }).success).toBe(false);
    }
  });

  it('blocks calculation until missing required values and impossible token counts are fixed', () => {
    const { inferred, ...line } = extracted;
    expect(inferred).toEqual(['inputTokens']);
    expect(reportInputSchema.safeParse({ lines: [line] }).success).toBe(false);
    const reviewed = { ...line, quality: 'balanced', prefixPercent: 12.5, outputTokens: 300 };
    expect(reportInputSchema.safeParse({ lines: [reviewed] }).success).toBe(true);
    expect(reportInputSchema.safeParse({ lines: [{ ...reviewed, modelId: 'openai/gpt-oss-20b', inputTokens: 140_000 }] }).success).toBe(false);
  });
});
