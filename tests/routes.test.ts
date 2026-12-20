import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as intake } from '../src/app/api/intake/route';
import { POST as save } from '../src/app/api/reports/route';
import { POST as lead } from '../src/app/api/leads/route';
import { generateMetadata } from '../src/app/r/[id]/page';
import { GET as card } from '../src/app/r/[id]/card/route';
import { analyze } from '../src/lib/engine';
import type { WorkloadLine } from '../src/lib/workload';

vi.mock('server-only', () => ({}));
const providerKeys = vi.hoisted(() => ({ geminiKey: '', openAIKey: 'fixture', emailProvider: 'resend' }));
vi.mock('../src/server/config', () => ({
  config: () => ({
    db: { url: 'https://database.example.test', key: 'fixture' },
    ...providerKeys,
    email: { provider: providerKeys.emailProvider, key: 'fixture', from: 'demo@example.test', appUrl: 'https://app.example.test' },
  }),
}));

const id = '40311327-ca70-4be3-a6cd-a167fca07e09';
const line: WorkloadLine = {
  modelId: 'gpt-6.3-astra', requests: 400_000, inputTokens: 3_000, outputTokens: 500,
  task: 'chat', quality: 'balanced', prefixPercent: 50, batchPercent: 25,
};
const draft = { ...line, inferred: ['prefixPercent'] };
const contact = { reportId: id, email: 'Tester+reports@example.test', company: 'Example Company', role: 'Technical lead', spendBand: '2k-10k', intent: 'call' };

function post(path: string, body: unknown) {
  return new Request(`https://app.example.test/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  providerKeys.geminiKey = '';
  providerKeys.openAIKey = 'fixture';
  providerKeys.emailProvider = 'resend';
});

describe('server routes with local fixtures', () => {
  it('selects Brevo on a Vercel origin and disables email if the selected key is missing', async () => {
    const { config } = await vi.importActual<typeof import('../src/server/config')>('../src/server/config');
    vi.stubEnv('EMAIL_PROVIDER', 'brevo');
    vi.stubEnv('APP_URL', undefined);
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'tokenbill.example.test');
    vi.stubEnv('RESEND_API_KEY', 'resend-fixture');
    vi.stubEnv('RESEND_FROM_EMAIL', 'demo@example.test');
    vi.stubEnv('BREVO_API_KEY', undefined);
    vi.stubEnv('BREVO_FROM_EMAIL', 'sender@example.test');
    expect(config().email).toBeUndefined();
    vi.stubEnv('BREVO_API_KEY', 'brevo-fixture');
    expect(config().email).toEqual({
      provider: 'brevo', key: 'brevo-fixture', from: 'sender@example.test', appUrl: 'https://tokenbill.example.test',
    });
  });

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

  it('extracts a workload with only a Gemini key and reserves against the shared budget first', async () => {
    providerKeys.geminiKey = 'gemini-fixture';
    providerKeys.openAIKey = '';
    const weeklyDescription = 'We use GPT-6.3 Astra for customer support chat, around 10,000 requests per week. Each request averages 2,000 input tokens and 350 output tokens.';
    const extracted = { modelId: 'gpt-6.3-astra', requests: 43_333, inputTokens: 2_000, outputTokens: 350,
      task: 'chat', quality: null, prefixPercent: null, batchPercent: null, inferred: ['requests'] };
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ lines: [extracted] }) }] } }] }));
    vi.stubGlobal('fetch', fetch);
    const response = await intake(post('intake', { description: weeklyDescription }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ lines: [extracted] });
    expect(fetch).toHaveBeenCalledTimes(3);
    const [budgetUrl, budgetRequest] = fetch.mock.calls[1];
    expect(budgetUrl).toContain('rpc/reserve_intake_for');
    expect(JSON.parse(budgetRequest.body)).toEqual({ p_provider: 'gemini' });
    const [providerUrl, providerRequest] = fetch.mock.calls[2];
    expect(providerUrl).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    expect(providerRequest.headers['x-goog-api-key']).toBe('gemini-fixture');
    const upload = JSON.parse(providerRequest.body);
    expect(upload).toMatchObject({ generationConfig: {
      maxOutputTokens: 2200, candidateCount: 1, thinkingConfig: { thinkingLevel: 'MINIMAL' },
      responseMimeType: 'application/json', responseJsonSchema: { type: 'object', required: ['lines'] },
    } });
    const lines = upload.generationConfig.responseJsonSchema.properties.lines;
    expect(lines).not.toHaveProperty('maxItems');
    expect(lines.items.required).toEqual(Object.keys(extracted));
    expect(lines.items.properties.requests).toEqual({ type: ['integer', 'null'] });
  });

  it('reports a rejected Gemini request without exposing the raw provider error', async () => {
    providerKeys.geminiKey = 'gemini-fixture';
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ error: { message: 'Raw details of provider request' } }, { status: 400 }));
    vi.stubGlobal('fetch', fetch);
    const response = await intake(post('intake', { description: 'We make 50,000 chat requests a month.' }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ message: 'Gemini rejected the intake request. Check the server API configuration, or enter the workload manually below.' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('prefers Gemini and returns its quota message without falling back to OpenAI', async () => {
    providerKeys.geminiKey = 'gemini-fixture';
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ error: 'RESOURCE_EXHAUSTED' }, { status: 429 }));
    vi.stubGlobal('fetch', fetch);
    const response = await intake(post('intake', { description: 'We make 50,000 chat requests a month.' }));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ message: expect.stringContaining('enter the workload manually') });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[2][0]).toContain('generativelanguage.googleapis.com');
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
    expect(JSON.parse(fetch.mock.calls[2][1].body)).toMatchObject({ report_id: id, email: 'tester+reports@example.test', company: contact.company, intent: 'call' });
    const savedLeadQuery = new URL(fetch.mock.calls[3][0]).searchParams;
    expect(savedLeadQuery.get('email')).toBe('eq.tester+reports@example.test');
    const [url, request] = fetch.mock.calls[4];
    expect(url).toBe('https://api.resend.com/emails');
    expect(request.headers['Idempotency-Key']).toBe(`tokenbill/${id}`);
    expect(JSON.parse(request.body)).toMatchObject({ to: ['tester+reports@example.test'], text: expect.stringContaining(`https://app.example.test/r/${id}`) });
    expect(fetch.mock.calls[5][1].method).toBe('PATCH');
  });

  it('explains the Resend test recipient restriction without returning the account email', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([{ snapshot: analyze([line]) }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(Response.json([{ id, accepted_at: null }]))
      .mockResolvedValueOnce(Response.json({ message: 'You can only send testing emails to your own email address (owner@example.test).' }, { status: 403 }));
    vi.stubGlobal('fetch', fetch);
    const response = await lead(post('leads', contact));
    expect(await response.json()).toEqual({ delivery: 'test_recipient_only' });
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('checks Brevo Free before sending a report to a recipient and persists acceptance', async () => {
    providerKeys.emailProvider = 'brevo';
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([{ snapshot: analyze([line]) }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(Response.json([{ id, accepted_at: null }]))
      .mockResolvedValueOnce(Response.json({ plan: [{ type: 'free', creditsType: 'sendLimit', credits: 300 }] }))
      .mockResolvedValueOnce(Response.json({ messageId: 'simulated' }, { status: 201 })).mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const response = await lead(post('leads', contact));
    expect(await response.json()).toEqual({ delivery: 'accepted' });
    expect(fetch.mock.calls[4][0]).toBe('https://api.brevo.com/v3/account');
    const [url, request] = fetch.mock.calls[5];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(request.headers['api-key']).toBe('fixture');
    expect(JSON.parse(request.body)).toMatchObject({
      sender: { name: 'Tokenbill', email: 'demo@example.test' },
      to: [{ email: 'tester+reports@example.test' }],
      headers: { idempotencyKey: id },
      htmlContent: expect.stringContaining(`https://app.example.test/r/${id}`),
    });
    expect(fetch.mock.calls[6][1].method).toBe('PATCH');
  });

  it.each([
    ['standard', 300, 'brevo_free_plan_required'],
    ['free', 0, 'brevo_quota'],
  ])('skips Brevo sends on plan %s with %i credits when the free-plan checks fail', async (type, credits, delivery) => {
    providerKeys.emailProvider = 'brevo';
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json([{ snapshot: analyze([line]) }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(Response.json([{ id, accepted_at: null }]))
      .mockResolvedValueOnce(Response.json({ plan: [{ type, creditsType: 'sendLimit', credits }] }));
    vi.stubGlobal('fetch', fetch);
    const response = await lead(post('leads', contact));
    expect(await response.json()).toEqual({ delivery });
    expect(fetch).toHaveBeenCalledTimes(5);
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
