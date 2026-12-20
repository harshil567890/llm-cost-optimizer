import { z } from 'zod';
import { parseCompletion, parseGeminiCompletion } from '@/lib/intake';
import { MAX_DESCRIPTION } from '@/lib/workload-fields';
import { config } from '@/server/config';
import { dbRequest } from '@/server/db';
import { requestGeminiIntake, requestOpenAIIntake } from '@/server/intake-provider';
import { problem, readJson, takeSlot } from '@/server/request';

export const maxDuration = 25;
const payload = z.strictObject({ description: z.string().trim().min(12).max(MAX_DESCRIPTION) });

export async function POST(request: Request) {
  const { db, geminiKey, openAIKey } = config();
  const key = geminiKey || openAIKey;
  if (!db || !key) return problem('AI intake is unavailable. Enter the workload manually below.', 503);

  const input = payload.safeParse(await readJson(request, 16_384));
  if (!input.success) return problem(`Use 12–${MAX_DESCRIPTION} characters for the workload description. You can also enter it manually.`, 400);

  try {
    if (!await takeSlot(request, 'intake')) return problem('Too many AI attempts this hour. Enter the workload manually below.', 429);
    const reserved = geminiKey
      ? await dbRequest<boolean>('rpc/reserve_intake_for', { p_provider: 'gemini' })
      : await dbRequest<boolean>('rpc/reserve_intake', {});
    if (reserved !== true) {
      return problem('AI intake is paused for today. Try after midnight UTC or continue manually below.', 429);
    }
  } catch {
    return problem('AI intake could not check its usage limits. Try later or enter the workload manually below.', 503);
  }

  const provider = geminiKey ? 'Gemini' : 'OpenAI';
  let response: Response;
  try {
    response = await (geminiKey ? requestGeminiIntake : requestOpenAIIntake)(key, input.data.description);
  } catch {
    return problem(`${provider} could not be reached. Try later or enter the workload manually below.`, 503);
  }

  if (response.status === 429) return problem(`${provider} reached its usage limit. Try later or enter the workload manually below.`, 429);
  if (response.status === 401 || response.status === 403) {
    return problem(`${provider} denied access. Check the server API key and project permissions, or enter the workload manually below.`, 503);
  }
  if (response.status === 400 || response.status === 404) {
    return problem(`${provider} rejected the intake request. Check the server API configuration, or enter the workload manually below.`, 503);
  }
  if (!response.ok) return problem(`${provider} is temporarily unavailable. Try later or enter the workload manually below.`, 503);

  try {
    const parsed = (geminiKey ? parseGeminiCompletion : parseCompletion)(await response.json());
    return Response.json(parsed, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return problem('AI could not extract a usable workload. Your form is still available below.', 503);
  }
}
