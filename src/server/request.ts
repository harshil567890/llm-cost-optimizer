import 'server-only';
import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { dbRequest } from './db';
import { config } from './config';

export function problem(message: string, status: number) {
  return Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function readJson(request: Request, maximumBytes: number): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return undefined;
  if (Number(request.headers.get('content-length')) > maximumBytes || !request.body) return undefined;

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBytes) return undefined;
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    return undefined;
  } finally {
    void reader.cancel().catch(() => {});
  }
}

export async function takeSlot(request: Request, scope: 'intake' | 'lead' | 'share') {
  // Vercel overwrites this header. In local development use one shared bucket.
  const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : undefined;
  const salt = process.env.RATE_LIMIT_SALT || config().db?.key || '';
  const hash = createHash('sha256').update(`${salt}:${ip && isIP(ip) ? ip : 'unknown'}`).digest('hex');
  return dbRequest<boolean>('rpc/take_request_slot', { p_scope: scope, p_client_hash: hash });
}
