import { catalog, catalogDate, modelsById, providers, type Model, type Rate, type Tier } from './catalog';
import type { WorkloadLine } from './workload';
import { modelFits } from './workload-fields';

export const cacheHitShare = 0.8;
export const routingShare = 0.25;
export const committedDiscount = 0.2;
export const highSavings = 1_000;
export const lowSavings = 50;
const million = 1_000_000;

export const leverNames = {
  downgrade: 'Model downgrade', batch: 'Batch pricing', caching: 'Prompt caching', routing: 'Smart routing',
} as const;
export type Lever = keyof typeof leverNames;
type Strategy = 'keep' | 'switch' | 'route';

function ratesFor(model: Model, input: number): Rate {
  return model.long && input > model.long.above ? model.long.rate : model.rate;
}

function tokensCost(line: WorkloadLine, input: number, output: number, share = 1) {
  return (line.inputTokens * input + line.outputTokens * output) * line.requests * share / million;
}

export function listCost(line: WorkloadLine, model: Model, share = 1) {
  const rate = ratesFor(model, line.inputTokens);
  return tokensCost(line, rate.input, rate.output, share);
}

function priceSlice(line: WorkloadLine, model: Model, share: number) {
  const rate = ratesFor(model, line.inputTokens);
  const list = listCost(line, model, share);
  const batchShare = rate.batch ? line.batchPercent / 100 : 0;
  const batchCost = rate.batch ? tokensCost(line, rate.batch[0], rate.batch[1], batchShare * share) : 0;
  const batch = Math.max(0, list * batchShare - batchCost);
  const realtime = list * (1 - batchShare);
  const rawPrefix = Math.floor(line.inputTokens * line.prefixPercent / 100);
  const cache = rate.cache;
  const prefix = cache?.step ? Math.floor(rawPrefix / cache.step) * cache.step : rawPrefix;
  const qualified = cache && prefix >= cache.min && line.requests * share * (1 - batchShare) >= 2;
  const prefixVolume = prefix * line.requests * share * (1 - batchShare) / million;
  const blendedCache = cache ? cache.read * cacheHitShare + cache.write * (1 - cacheHitShare) : rate.input;
  const caching = qualified ? Math.max(0, (rate.input - blendedCache) * prefixVolume) : 0;
  const listRealtime = Math.max(0, realtime - (caching > 0 ? prefixVolume * rate.input : 0));
  return { list, batch, caching, listRealtime, total: Math.max(0, list - batch - caching) };
}

export const tierLabels: Record<Tier, string> = { 3: 'Frontier', 2: 'Balanced', 1: 'Economy' };
const qualityFloor = { frontier: 3, balanced: 2, economical: 1 } as const;

function identify(model: Model) {
  return { id: model.id, name: model.name, provider: providers[model.provider], source: model.source };
}

export function analyzeLine(line: WorkloadLine, universe: readonly Model[] = catalog) {
  const current = universe.find((model) => model.id === line.modelId) ?? modelsById.get(line.modelId);
  if (!current) throw new Error('Unknown model');

  const eligible = universe.filter((model) => modelFits(model, line.inputTokens, line.outputTokens));
  const options = eligible.filter((model) => model.tiers[line.task] >= qualityFloor[line.quality])
    .map((model) => ({ model, cost: listCost(line, model) }))
    .sort((a, b) => a.cost - b.cost || b.model.tiers[line.task] - a.model.tiers[line.task] || a.model.id.localeCompare(b.model.id));
  const currentCost = listCost(line, current);

  const keep = priceSlice(line, current, 1);
  const cheapest = options[0];
  const replacement = cheapest && cheapest.cost < currentCost ? cheapest.model : undefined;
  const switched = replacement ? priceSlice(line, replacement, 1) : undefined;

  // A screened, narrow subset can have a lower quality floor than the full workload.
  const canRoute = line.quality !== 'frontier' && current.tiers[line.task] >= qualityFloor[line.quality] &&
    ['chat', 'classification', 'summarization', 'rag'].includes(line.task) && line.requests >= 4;
  const small = canRoute ? eligible.filter((model) => model.slot === 'Smallest' && model.id !== current.id)
    .sort((a, b) => listCost(line, a) - listCost(line, b))[0] : undefined;
  const smallSlice = small && listCost(line, small) < currentCost ? priceSlice(line, small, routingShare) : undefined;
  const currentSlice = smallSlice ? priceSlice(line, current, 1 - routingShare) : undefined;
  const routed = smallSlice && currentSlice ? {
    list: smallSlice.list + currentSlice.list,
    total: smallSlice.total + currentSlice.total,
    batch: smallSlice.batch + currentSlice.batch,
    caching: smallSlice.caching + currentSlice.caching,
    listRealtime: smallSlice.listRealtime + currentSlice.listRealtime,
  } : undefined;

  const candidates: { kind: Strategy; price: typeof keep }[] = [{ kind: 'keep', price: keep }];
  if (switched && replacement) candidates.push({ kind: 'switch', price: switched });
  if (routed && small) candidates.push({ kind: 'route', price: routed });
  const chosen = candidates.reduce((best, candidate) => candidate.price.total < best.price.total - 1e-9 ? candidate : best);
  const savings = Math.max(0, currentCost - chosen.price.total);
  const modelSavings = Math.max(0, currentCost - chosen.price.list);
  const contributions: Record<Lever, number> = {
    downgrade: chosen.kind === 'switch' ? modelSavings : 0,
    routing: chosen.kind === 'route' ? modelSavings : 0,
    batch: chosen.price.batch,
    caching: chosen.price.caching,
  };

  let change = `Keep ${current.name}`;
  let reason = current.tiers[line.task] < qualityFloor[line.quality]
    ? 'Your current model is below the selected quality floor in our rubric. Evaluate qualifying options before choosing a migration.'
    : 'This model is the lowest-cost option after eligible discounts or there is no cheaper qualifying alternative.';
  if (chosen.kind === 'switch' && replacement) {
    change = `Switch to ${replacement.name}`;
    reason = `It clears your task’s quality floor and costs less after applying eligible discounts to the new model.`;
  } else if (chosen.kind === 'route' && small) {
    change = `Route 25% to ${small.name}`;
    reason = 'Send only easy requests that pass a quality check to the small model and keep the remaining traffic on your current model.';
  } else if (savings > 0 && current.tiers[line.task] >= qualityFloor[line.quality]) {
    reason = `Keeping the model and using ${contributions.batch && contributions.caching ? 'batch and cache pricing' : contributions.batch ? 'batch pricing' : 'prompt caching'} is cheaper than the modeled alternatives.`;
  }

  return {
    line, current: identify(current), currentCost, optimized: chosen.price.total, savings, change, reason, contributions,
    options: options.slice(0, 3).map(({ model, cost }) => ({ ...identify(model), cost, tier: tierLabels[model.tiers[line.task]], note: model.note })),
    scenarios: {
      keep: keep.total,
      downgrade: replacement && switched ? { model: identify(replacement), cost: switched.total } : null,
      routing: small && routed ? { model: identify(small), cost: routed.total } : null,
    },
    committed: chosen.price.listRealtime * committedDiscount,
  };
}

export function analyze(lines: WorkloadLine[]) {
  const details = lines.map((line) => analyzeLine(line));
  const totals = details.reduce((sum, detail) => ({
    current: sum.current + detail.currentCost,
    optimized: sum.optimized + detail.optimized,
    monthly: sum.monthly + detail.savings,
    committed: sum.committed + detail.committed,
    contributions: {
      downgrade: sum.contributions.downgrade + detail.contributions.downgrade,
      batch: sum.contributions.batch + detail.contributions.batch,
      caching: sum.contributions.caching + detail.contributions.caching,
      routing: sum.contributions.routing + detail.contributions.routing,
    },
  }), { current: 0, optimized: 0, monthly: 0, committed: 0, contributions: { downgrade: 0, batch: 0, caching: 0, routing: 0 } });
  return { version: 1 as const, pricingDate: catalogDate, details, ...totals, annual: totals.monthly * 12 };
}

export type Report = ReturnType<typeof analyze>;
