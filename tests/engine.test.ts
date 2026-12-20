import { describe, expect, it } from 'vitest';
import { catalog, modelsById, providers, type Model } from '../src/lib/catalog';
import { analyze, analyzeLine, listCost } from '../src/lib/engine';
import type { WorkloadLine } from '../src/lib/workload';

const base: WorkloadLine = {
  modelId: 'gpt-6.3-astra', requests: 1_000, inputTokens: 2_000, outputTokens: 500,
  task: 'chat', quality: 'frontier', prefixPercent: 0, batchPercent: 0,
};
const astra = modelsById.get(base.modelId)!;

describe('deterministic pricing', () => {
  it('prices input and output separately in millions of tokens', () => {
    expect(listCost(base, astra)).toBe(36);
  });

  it('uses verified long-context rates once the threshold is crossed', () => {
    const sol = modelsById.get('gpt-6.2-sol')!;
    expect(listCost({ ...base, inputTokens: 272_000 }, sol)).toBe(549);
    expect(listCost({ ...base, inputTokens: 272_001 }, sol)).toBeCloseTo(1_095.504);
  });

  it('prices a cache miss as a write and excludes short prefixes', () => {
    const result = analyzeLine({ ...base, prefixPercent: 60 }, [astra]);
    expect(result.contributions.caching).toBeCloseTo(1.152 * (8 - (0.8 * 0.4 + 0.2 * 10)));
    const short = analyzeLine({ ...base, prefixPercent: 30 }, [astra]);
    expect(short.contributions.caching).toBe(0);
  });

  it('batches only the eligible share and makes no caching claim on all-batch traffic', () => {
    const quarter = analyzeLine({ ...base, batchPercent: 25 }, [astra]);
    expect(quarter.contributions.batch).toBe(4.5);
    const all = analyzeLine({ ...base, batchPercent: 100, prefixPercent: 100 }, [astra]);
    expect(all.optimized).toBe(18);
    expect(all.contributions.caching).toBe(0);
    expect(all.committed).toBe(0);
  });

  it('does not double-count a downgrade, routing, batch, cache or committed capacity', () => {
    const replacement: Model = {
      ...astra, id: 'synthetic', name: 'Synthetic model', slot: 'Smallest',
      rate: { input: 2, output: 4, batch: [1, 2], cache: { read: 0.2, write: 2.5, min: 512 } },
    };
    const result = analyzeLine({ ...base, quality: 'balanced', prefixPercent: 50, batchPercent: 50 }, [astra, replacement]);
    // Old list $36. New list $6. Batch half at half price saves $1.50.
    // 500,000 remaining prefix tokens cost $0.66/M instead of $2.00/M, saving $0.67.
    expect(result.currentCost).toBe(36);
    expect(result.optimized).toBeCloseTo(3.83);
    expect(result.contributions).toMatchObject({ downgrade: 30, routing: 0, batch: 1.5 });
    expect(result.contributions.caching).toBeCloseTo(0.67);
    expect(Object.values(result.contributions).reduce((a, b) => a + b)).toBeCloseTo(result.currentCost - result.optimized);
    expect(result.committed).toBeCloseTo(0.4);
  });

  it('routes only a screened quarter and never routes a frontier-only line', () => {
    const small: Model = { ...astra, id: 'small', name: 'Small', slot: 'Smallest', rate: { input: 2, output: 4 }, tiers: { ...astra.tiers, chat: 1 } };
    const routed = analyzeLine({ ...base, quality: 'balanced' }, [astra, small]);
    expect(routed.scenarios.routing?.cost).toBe(28.5);
    expect(routed.contributions.routing).toBe(7.5);
    expect(routed.contributions.downgrade).toBe(0);
    expect(analyzeLine(base, [astra, small]).scenarios.routing).toBeNull();
  });

  it('filters recommendations by task and token limits and returns at most three', () => {
    const result = analyzeLine({ ...base, inputTokens: 150_000, outputTokens: 1_000 });
    expect(result.options).toHaveLength(3);
    for (const option of result.options) {
      expect(option.tier).toBe('Frontier');
      expect(modelsById.get(option.id)?.context).toBeGreaterThanOrEqual(151_000);
    }
    expect(result.options.map(({ cost }) => cost)).toEqual(result.options.map(({ cost }) => cost).sort((a, b) => a - b));
  });

  it('produces zero savings for already-efficient requests and annualizes a multi-line report', () => {
    const low = analyzeLine({ ...base, modelId: 'ministral-3b-2512', quality: 'economical' });
    expect(low.savings).toBe(0);
    const report = analyze([base, { ...base, quality: 'economical', task: 'classification' }]);
    expect(report.monthly).toBeCloseTo(report.current - report.optimized);
    expect(report.annual).toBeCloseTo(12 * report.monthly);
  });

  it('covers six provider categories and three catalog slots per category', () => {
    expect(Object.keys(providers)).toHaveLength(6);
    expect(modelsById.size).toBe(catalog.length);
    for (const provider of Object.keys(providers)) {
      expect(new Set(catalog.filter((model) => model.provider === provider).map(({ slot }) => slot)))
        .toEqual(new Set(['Flagship', 'Mid-tier', 'Smallest']));
    }
  });
});
