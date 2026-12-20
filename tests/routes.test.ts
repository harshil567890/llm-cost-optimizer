import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as intake } from '../src/app/api/intake/route';
import { POST as save } from '../src/app/api/reports/route';
import { POST as lead } from '../src/app/api/leads/route';
import { generateMetadata } from '../src/app/r/[id]/page';
import { GET as card } from '../src/app/r/[id]/card/route';
import { analyze } from '../src/lib/engine';
import type { WorkloadLine } from '../src/lib/workload';

vi.mock('server-only', () => ({}));
vi.mock('../src/server/config', () => ({
  config: () => ({
    db: { url: 'https://database.example.test', key: 'fixture' },
    openAIKey: 'fixture',
    email: { key: 'fixture', from: 'demo@example.test', appUrl: 'https://app.example.test' },
  }),
}));

const id = '40311327-ca70-4be3-a6cd-a167fca07e09';
const line: WorkloadLine = {
  modelId: 'gpt-6.3-astra', requests: 400_000, inputTokens: 3_000, outputTokens: 500,
  task: 'chat', quality: 'balanced', prefixPercent: 50, batchPercent: 25,
};
const draft = { ...line, inferred: ['prefixPercent'] };
const contact = { reportId: id, email: 'Tester@example.test', company: 'Example Company', role: 'Technical lead', spendBand: '2k-10k', intent: 'call' };

function post(path: string, body: unknown) {
  return new Request(`https://app.example.test/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

afterEach(() => vi.unstubAllGlobals());

describe('server routes with local fixtures', () => {
  it('fails closed when the shared intake budget cannot reserve a slot', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(false));
    vi.stubGlobal('fetch', fetch);
    const response = await intake(post('intake', { description: 'We make 50,000 chat requests a month.' }));
    expect(response.status).toBe(429);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][0]).toContain('rpc/reserve_intake');
  });

  it('makes one bounded LLM request and returns only validated fields for review', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ lines: [draft] }) } }] }));
    vi.stubGlobal('fetch', fetch);
    const response = await intake(post('intake', { description: 'We run a large monthly customer support workload.' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ lines: [draft] });
    expect(fetch).toHaveBeenCalledTimes(3);
    const upload = JSON.parse(fetch.mock.calls[2][1].body);
    expect(upload).toMatchObject({ max_completion_tokens: 2200, n: 1, reasoning_effort: 'none',
      response_format: { type: 'json_schema', json_schema: { strict: true } } });
  });

  it('validates inputs and stores an anonymous server-computed snapshot', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([{ id }], { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    expect((await save(post('reports', { lines: [line], email: contact.email }))).status).toBe(400);
    const response = await save(post('reports', { lines: [line] }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id, path: `/r/${id}` });
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ snapshot: analyze([line]) });
  });

  it('stores the contact separately and requests one transactional report email', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([{ snapshot: analyze([line]) }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(Response.json([{ id, accepted_at: null }]))
      .mockResolvedValueOnce(Response.json({ id: 'simulated-email' }, { status: 201 })).mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const response = await lead(post('leads', contact));
    expect(await response.json()).toEqual({ delivery: 'accepted' });
    expect(JSON.parse(fetch.mock.calls[2][1].body)).toMatchObject({ report_id: id, email: 'tester@example.test', company: contact.company, intent: 'call' });
    const [url, request] = fetch.mock.calls[4];
    expect(url).toBe('https://api.resend.com/emails');
    expect(request.headers['Idempotency-Key']).toBe(`tokenbill/${id}`);
    expect(JSON.parse(request.body)).toMatchObject({ to: ['tester@example.test'], text: expect.stringContaining(`https://app.example.test/r/${id}`) });
    expect(fetch.mock.calls[5][1].method).toBe('PATCH');
  });

  it('builds social metadata and a 1200×630 PNG using only the anonymous snapshot', async () => {
    const report = analyze([line]);
    const fetch = vi.fn((input: string | URL) => {
      if (String(input).startsWith('https://database.example.test/')) return Promise.resolve(Response.json([{ snapshot: report }]));
      // The Node image renderer falls back to reading its packaged WASM after fetch rejects a local path.
      return Promise.reject(new TypeError('No network access in this fixture'));
    });
    vi.stubGlobal('fetch', fetch);
    const params = Promise.resolve({ id });
    const metadata = await generateMetadata({ params });
    expect(metadata).toMatchObject({ robots: { index: false }, twitter: { card: 'summary_large_image' },
      openGraph: { images: [{ url: `/r/${id}/card`, width: 1200, height: 630 }] } });
    const image = await card(new Request(`https://app.example.test/r/${id}/card`), { params });
    expect(image.headers.get('content-type')).toBe('image/png');
    const bytes = Buffer.from(await image.arrayBuffer());
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    const databaseCalls = fetch.mock.calls.map(([url]) => String(url)).filter((url) => url.startsWith('https://database.example.test/'));
    expect(databaseCalls).toHaveLength(2);
    expect(databaseCalls.every((url) => url.endsWith('select=snapshot'))).toBe(true);
  });
});
