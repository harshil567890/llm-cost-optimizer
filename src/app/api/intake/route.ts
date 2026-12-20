import { z } from 'zod';
import { COMPLETION_LIMIT, INTAKE_MODEL, INTAKE_TIMEOUT_MS, intakeJsonSchema, intakePrompt, parseCompletion } from '@/lib/intake';
import { MAX_DESCRIPTION } from '@/lib/workload-fields';
import { config } from '@/server/config';
import { dbRequest } from '@/server/db';
import { problem, readJson, takeSlot } from '@/server/request';

export const maxDuration = 25;
const payload = z.strictObject({ description: z.string().trim().min(12).max(MAX_DESCRIPTION) });

export async function POST(request: Request) {
  const { db, openAIKey } = config();
  if (!db || !openAIKey) return problem('AI intake is unavailable. Enter the workload manually below.', 503);

  const input = payload.safeParse(await readJson(request, 16_384));
  if (!input.success) return problem(`Use 12–${MAX_DESCRIPTION} characters for the workload description. You can also enter it manually.`, 400);

  try {
    if (!await takeSlot(request, 'intake')) return problem('Too many AI attempts this hour. Enter the workload manually below.', 429);
    if (!await dbRequest<boolean>('rpc/reserve_intake', {})) {
      return problem('AI intake is paused for today. Try after midnight UTC or continue manually below.', 429);
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openAIKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
      body: JSON.stringify({
        model: INTAKE_MODEL, store: false, n: 1, service_tier: 'default', reasoning_effort: 'none',
        max_completion_tokens: COMPLETION_LIMIT,
        messages: [{ role: 'system', content: intakePrompt }, { role: 'user', content: input.data.description }],
        response_format: { type: 'json_schema', json_schema: { name: 'workload_intake', strict: true, schema: intakeJsonSchema() } },
      }),
    });
    if (!response.ok) throw new Error('Intake provider error');
    return Response.json(parseCompletion(await response.json()), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return problem('AI could not extract a usable workload. Your form is still available below.', 503);
  }
}
