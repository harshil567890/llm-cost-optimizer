import 'server-only';
import { z } from 'zod';

export type EmailSettings =
  | { provider: 'resend'; key: string; from: string; appUrl: string }
  | { provider: 'brevo'; key: string; from: string; appUrl: string };

const senderAddress = z.email().max(254);

function emailSettings(appUrl: string | undefined): EmailSettings | undefined {
  if (!appUrl) return;
  const provider = process.env.EMAIL_PROVIDER?.trim() || 'resend';
  if (provider === 'brevo') {
    const key = process.env.BREVO_API_KEY?.trim();
    const from = process.env.BREVO_FROM_EMAIL?.trim();
    if (key && from && senderAddress.safeParse(from).success) return { provider, key, from, appUrl };
  } else if (provider === 'resend') {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (key && from) return { provider, key, from, appUrl };
  }
}

function origin(value: string | undefined, local = false) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (local && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
      ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

export function config() {
  const supabaseUrl = origin(process.env.SUPABASE_URL, true);
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const appUrl = origin(process.env.APP_URL ?? (vercelHost ? `https://${vercelHost}` : undefined), true);
  const bookingLink = process.env.METERLINE_BOOKING_URL;
  return {
    db: supabaseUrl && supabaseKey ? { url: supabaseUrl, key: supabaseKey } : undefined,
    geminiKey: process.env.GEMINI_API_KEY?.trim(),
    openAIKey: process.env.OPENAI_API_KEY,
    email: emailSettings(appUrl),
    appUrl,
    bookingLink: origin(bookingLink) ? bookingLink : undefined,
  };
}
