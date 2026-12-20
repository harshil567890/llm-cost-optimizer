import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import type { Report } from '@/lib/engine';
import { config } from './config';

export const reportIdSchema = z.uuidv4();

export async function dbRequest<T>(path: string, data?: unknown, options?: { prefer?: string; method?: string }): Promise<T> {
  const db = config().db;
  if (!db) throw new Error('Storage unavailable');
  const response = await fetch(`${db.url}/rest/v1/${path}`, {
    method: options?.method ?? (data ? 'POST' : 'GET'),
    headers: {
      apikey: db.key,
      ...(db.key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${db.key}` }),
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(options?.prefer ? { Prefer: options.prefer } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(3500),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Storage returned ${response.status}`);
  if (response.status === 204 || options?.prefer?.includes('return=minimal')) return undefined as T;
  return response.json() as Promise<T>;
}

export const getReport = cache(async (id: string) => {
  if (!reportIdSchema.safeParse(id).success || !config().db) return null;
  const rows = await dbRequest<{ snapshot: Report }[]>(`reports?id=eq.${id}&select=snapshot`);
  const report = rows[0]?.snapshot;
  return report?.version === 1 ? report : null;
});
