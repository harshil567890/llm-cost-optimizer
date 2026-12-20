import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const database = new PGlite();
const requestSlot = (scope: string, hash: string) => database.query<{ allowed: boolean }>('select public.take_request_slot($1,$2) as allowed', [scope, hash]);

beforeAll(async () => {
  await database.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  const directory = new URL('../supabase/migrations/', import.meta.url);
  for (const name of (await readdir(directory)).sort()) {
    await database.exec(await readFile(new URL(name, directory), 'utf8'));
  }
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
      for (const statement of ['select * from public.reports', 'select * from public.leads', 'select public.reserve_intake()', "select public.reserve_intake_for('gemini')"]) {
        await expect(database.exec(statement)).rejects.toThrow(/permission denied/);
      }
    } finally {
      await database.exec('reset role');
    }
  });

  it('reserves $0.48 for Gemini and $0.24 for OpenAI from the same daily total', async () => {
    await database.exec('delete from public.intake_budget');
    const paused = await database.query<{ paused: boolean }>("select (clock_timestamp() at time zone 'UTC')::time >= time '23:55' as paused");
    const openAI = await database.query<{ allowed: boolean }>('select public.reserve_intake() as allowed');
    expect(openAI.rows[0].allowed).toBe(!paused.rows[0].paused);
    const gemini = await Promise.all(Array.from({ length: 10 }, () => database.query<{ allowed: boolean }>("select public.reserve_intake_for('gemini') as allowed")));
    expect(gemini.filter(({ rows }) => rows[0].allowed)).toHaveLength(paused.rows[0].paused ? 0 : 9);
    const finalOpenAI = await database.query<{ allowed: boolean }>('select public.reserve_intake() as allowed');
    expect(finalOpenAI.rows[0].allowed).toBe(!paused.rows[0].paused);
    const unknown = await database.query<{ allowed: boolean }>("select public.reserve_intake_for('unknown') as allowed");
    expect(unknown.rows[0].allowed).toBe(false);
    const total = await database.query<{ reserved_microusd: number }>('select reserved_microusd from public.intake_budget');
    expect(total.rows[0]?.reserved_microusd ?? 0).toBe(paused.rows[0].paused ? 0 : 4_800_000);
  });
});
