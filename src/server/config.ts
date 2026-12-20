import 'server-only';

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
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const appUrl = origin(process.env.APP_URL ?? (vercelHost ? `https://${vercelHost}` : undefined), true);
  const bookingLink = process.env.METERLINE_BOOKING_URL;
  return {
    db: supabaseUrl && supabaseKey ? { url: supabaseUrl, key: supabaseKey } : undefined,
    openAIKey: process.env.OPENAI_API_KEY,
    email: resendKey && from && appUrl ? { key: resendKey, from, appUrl } : undefined,
    appUrl,
    bookingLink: origin(bookingLink) ? bookingLink : undefined,
  };
}
