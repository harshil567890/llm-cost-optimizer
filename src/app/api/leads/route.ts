import { z } from 'zod';
import { highSavings, lowSavings } from '@/lib/engine';
import { config } from '@/server/config';
import { dbRequest, getReport, reportIdSchema } from '@/server/db';
import { problem, readJson, takeSlot } from '@/server/request';

export const maxDuration = 25;
const payload = z.strictObject({
  reportId: reportIdSchema,
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  company: z.string().trim().max(100),
  role: z.string().trim().max(80),
  spendBand: z.enum(['', 'under-500', '500-2k', '2k-10k', '10k-plus']),
  intent: z.enum(['report', 'alerts', 'call']),
});

export async function POST(request: Request) {
  const settings = config();
  if (!settings.db) return problem('Report saving is unavailable right now.', 503);
  const input = payload.safeParse(await readJson(request, 4096));
  if (!input.success) return problem('Enter a valid email address and check the optional fields.', 400);
  const { reportId, email, company, role, spendBand, intent } = input.data;

  try {
    if (!await takeSlot(request, 'lead')) return problem('Too many submissions this hour. Try again in the next hour.', 429);
    const report = await getReport(reportId);
    if (!report) return problem('This report expired or could not be found.', 404);
    if ((intent === 'call' && report.monthly <= highSavings) || (intent === 'alerts' && report.monthly >= lowSavings)) {
      return problem('This signup option does not apply to this report.', 400);
    }

    await dbRequest('leads?on_conflict=report_id,email,intent', {
      report_id: reportId, email, company: company || null, role: role || null, spend_band: spendBand || null, intent,
    }, { prefer: 'resolution=ignore-duplicates,return=minimal' });

    if (!settings.email) return Response.json({ delivery: 'unavailable' });
    const query = new URLSearchParams({ report_id: `eq.${reportId}`, email: `eq."${email}"`, intent: `eq.${intent}`, select: 'id,accepted_at' });
    const [lead] = await dbRequest<{ id: string; accepted_at: string | null }[]>(`leads?${query}`);
    if (lead.accepted_at) return Response.json({ delivery: 'accepted' });

    const url = `${settings.email.appUrl}/r/${reportId}`;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${settings.email.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `tokenbill/${lead.id}` },
        signal: AbortSignal.timeout(6500),
        body: JSON.stringify({ from: settings.email.from, to: [email], subject: 'Your Tokenbill savings report',
          text: `Here is your Tokenbill report: ${url}\n\nThis link is public to anyone who has it. Your contact details are separate from the report.` }),
      });
      if (!response.ok) return Response.json({ delivery: 'failed' });
      await dbRequest(`leads?id=eq.${lead.id}`, { accepted_at: new Date().toISOString() }, { method: 'PATCH', prefer: 'return=minimal' });
      return Response.json({ delivery: 'accepted' });
    } catch {
      return Response.json({ delivery: 'failed' });
    }
  } catch {
    return problem('We could not save your request. Keep the report link and try again.', 503);
  }
}
