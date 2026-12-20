import { z } from 'zod';
import { modelIds, modelsById } from './catalog';
import { MAX_LINES, modelFits, tasks, type Task } from './workload-fields';

const workloadFields = {
  modelId: z.enum(modelIds),
  requests: z.int().min(1).max(100_000_000),
  inputTokens: z.int().min(1).max(1_048_576),
  outputTokens: z.int().min(0).max(393_216),
  task: z.enum(Object.keys(tasks) as Task[]),
  quality: z.enum(['frontier', 'balanced', 'economical']),
  prefixPercent: z.number().min(0).max(100),
  batchPercent: z.number().min(0).max(100),
};

export const lineSchema = z.strictObject(workloadFields).superRefine((line, ctx) => {
  const model = modelsById.get(line.modelId);
  if (!model || !modelFits(model, line.inputTokens, line.outputTokens)) {
    ctx.addIssue({ code: 'custom', path: ['inputTokens'], message: 'Input and output exceed this model’s limits.' });
  }
});

export const reportInputSchema = z.strictObject({ lines: z.array(lineSchema).min(1).max(MAX_LINES) });
export type WorkloadLine = z.infer<typeof lineSchema>;

const fieldNames = ['modelId', 'requests', 'inputTokens', 'outputTokens', 'task', 'quality', 'prefixPercent', 'batchPercent'] as const;
const fieldSchema = z.enum(fieldNames);
export type Field = z.infer<typeof fieldSchema>;

export const intakeSchema = z.strictObject({
  lines: z.array(z.strictObject({
    modelId: workloadFields.modelId.nullable(),
    requests: workloadFields.requests.nullable(),
    inputTokens: workloadFields.inputTokens.nullable(),
    outputTokens: workloadFields.outputTokens.nullable(),
    task: workloadFields.task.nullable(),
    quality: workloadFields.quality.nullable(),
    prefixPercent: workloadFields.prefixPercent.nullable(),
    batchPercent: workloadFields.batchPercent.nullable(),
    inferred: z.array(fieldSchema).max(fieldNames.length),
  }).superRefine((line, ctx) => {
    if (new Set(line.inferred).size !== line.inferred.length || line.inferred.some((field) => line[field] === null)) {
      ctx.addIssue({ code: 'custom', path: ['inferred'], message: 'Inferred fields must be unique and populated.' });
    }
  })).min(1).max(MAX_LINES),
});

export type ExtractedLine = z.infer<typeof intakeSchema>['lines'][number];
export const draftSchema = z.strictObject({
  modelId: z.union([workloadFields.modelId, z.literal('')]),
  requests: z.string().max(24),
  inputTokens: z.string().max(24),
  outputTokens: z.string().max(24),
  task: z.union([workloadFields.task, z.literal('')]),
  quality: z.union([workloadFields.quality, z.literal('')]),
  prefixPercent: z.string().max(24),
  batchPercent: z.string().max(24),
  inferred: z.array(fieldSchema).max(fieldNames.length),
});

export type Draft = z.infer<typeof draftSchema>;
export const savedDraftSchema = z.array(draftSchema).min(1).max(MAX_LINES);
