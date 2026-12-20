import 'server-only';
import { z } from 'zod';
import type { EmailSettings } from './config';

const accountSchema = z.object({
  plan: z.array(z.object({
    type: z.string(),
    creditsType: z.string(),
    credits: z.number(),
  })),
});
const subject = 'Your Tokenbill savings report';
const privacyNotice = 'This link is public to anyone who has it. Your contact details are separate from the report.';

export async function sendReportEmail(settings: EmailSettings, leadId: string, reportId: string, recipient: string) {
  const url = `${settings.appUrl}/r/${reportId}`;
  const text = `Here is your Tokenbill report: ${url}\n\n${privacyNotice}`;
  const signal = AbortSignal.timeout(6500);

  if (settings.provider === 'brevo') {
    const headers = { 'api-key': settings.key, 'Content-Type': 'application/json' };
    const account = await fetch('https://api.brevo.com/v3/account', { headers, signal, cache: 'no-store', redirect: 'error' });
    if (account.status === 401 || account.status === 403) return 'brevo_auth_failed';
    if (account.status === 429) return 'brevo_quota';
    if (!account.ok) return 'brevo_free_plan_required';
    const parsed = accountSchema.safeParse(await account.json());
    if (!parsed.success || parsed.data.plan.some(({ type }) => type !== 'free' && type !== 'sms')) {
      return 'brevo_free_plan_required';
    }
    const free = parsed.data.plan.find(({ type, creditsType }) => type === 'free' && creditsType === 'sendLimit');
    if (!free) return 'brevo_free_plan_required';
    if (free.credits <= 0) return 'brevo_quota';

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers, signal, redirect: 'error',
      body: JSON.stringify({
        sender: { name: 'Tokenbill', email: settings.from },
        to: [{ email: recipient }],
        subject,
        textContent: text,
        htmlContent: `<p><a href="${url}">Open your Tokenbill report</a></p><p>${privacyNotice}</p>`,
        headers: { idempotencyKey: leadId },
      }),
    });
    if (response.ok) return 'accepted';
    if (response.status === 429) return 'brevo_quota';
    const error = await response.json().catch(() => null);
    if (error?.code === 'duplicate_parameter' && /idempotency key/i.test(error.message ?? '')) return 'accepted';
    return 'failed';
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `tokenbill/${leadId}` },
    signal,
    body: JSON.stringify({ from: settings.from, to: [recipient], subject, text }),
  });
  if (response.status === 403) {
    const error = await response.json().catch(() => null);
    if (typeof error?.message === 'string' && /only send testing emails to your own email address/i.test(error.message)) {
      return 'test_recipient_only';
    }
  }
  return response.ok ? 'accepted' : 'failed';
}
