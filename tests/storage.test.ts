import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const database = new PGlite();
const requestSlot = (scope: string, hash: string) => database.query<{ allowed: boolean }>('select public.take_request_slot($1,$2) as allowed', [scope, hash]);

beforeAll(async () => {
  await database.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  const migration = await readFile(new URL('../supabase/migrations/202612200001_initial.sql', import.meta.url), 'utf8');
  await database.exec(migration);
}, 20_000);

afterAll(() => database.close());

describe('Postgres guardrails', () => {
  it('limits each operation and IP bucket independently', async () => {
    const hash = 'a'.repeat(64);
    const leads = await Promise.all(Array.from({ length: 7 }, () => requestSlot('lead', hash)));
    expect(leads.filter(({ rows }) => rows[0].allowed)).toHaveLength(5);
    expect((await requestSlot('intake', hash)).rows[0].allowed).toBe(true);
    expect((await requestSlot('lead', 'b'.repeat(64))).rows[0].allowed).toBe(true);
  });

  it('caps all visitors at a combined $4.80 in conservatively reserved daily intake', async () => {
    // An independent connection can set its session time zone; the cap is based on UTC.
    await database.exec("set time zone 'Asia/Kolkata'");
    const charges = await Promise.all(Array.from({ length: 24 }, () => database.query<{ allowed: boolean }>('select public.reserve_intake() as allowed')));
    const pause = await database.query<{ paused: boolean }>("select (clock_timestamp() at time zone 'UTC')::time >= time '23:55' as paused");
    const successful = charges.filter(({ rows }) => rows[0].allowed).length;
    expect(successful).toBe(pause.rows[0].paused ? 0 : 20);
    const total = await database.query<{ reserved_microusd: number }>('select reserved_microusd from public.intake_budget');
    expect(total.rows[0]?.reserved_microusd ?? 0).toBe(successful * 240_000);
  });

  it('denies anonymous report, lead and budget access through the data role', async () => {
    await database.exec('set role anon');
    try {
      for (const statement of ['select * from public.reports', 'select * from public.leads', 'select public.reserve_intake()']) {
        await expect(database.exec(statement)).rejects.toThrow(/permission denied/);
      }
    } finally {
      await database.exec('reset role');
    }
  });
});
