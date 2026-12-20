import { analyze } from '@/lib/engine';
import { reportInputSchema } from '@/lib/workload';
import { config } from '@/server/config';
import { dbRequest } from '@/server/db';
import { problem, readJson, takeSlot } from '@/server/request';

export async function POST(request: Request) {
  if (!config().db) return problem('Sharing needs report storage. Your estimate is still available here.', 503);
  const input = reportInputSchema.safeParse(await readJson(request, 10_240));
  if (!input.success) return problem('Review the workload fields before creating a link.', 400);

  try {
    if (!await takeSlot(request, 'share')) return problem('Too many reports this hour. Try again in the next hour.', 429);
    const [report] = await dbRequest<{ id: string }[]>('reports?select=id', { snapshot: analyze(input.data.lines) }, { prefer: 'return=representation' });
    return Response.json({ id: report.id, path: `/r/${report.id}` }, { status: 201 });
  } catch {
    return problem('Report storage is temporarily unavailable. Your estimate is still available here.', 503);
  }
}
