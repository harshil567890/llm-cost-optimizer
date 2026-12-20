'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Calculator, ChevronDown, CircleHelp, FileText, Layers2, Plus, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { catalog, catalogDate, modelsById, providers, type Provider } from '@/lib/catalog';
import { analyze, type Report } from '@/lib/engine';
import { money } from '@/lib/display';
import type { Draft, Field, WorkloadLine } from '@/lib/workload';
import { emptyDraft, MAX_DESCRIPTION, MAX_LINES, qualities, readDraft, tasks, toDraft } from '@/lib/workload-fields';
import { ReportBody } from './report';
import { ReportActions } from './report-actions';

const storageKey = 'tokenbill.workload.v1';
const example: WorkloadLine[] = [
  { modelId: 'gpt-6.3-astra', requests: 420_000, inputTokens: 3_200, outputTokens: 520, task: 'chat', quality: 'balanced', prefixPercent: 45, batchPercent: 5 },
  { modelId: 'claude-sonnet-5-5', requests: 800_000, inputTokens: 1_600, outputTokens: 160, task: 'classification', quality: 'economical', prefixPercent: 55, batchPercent: 90 },
];

type Row = { key: number; draft: Draft };
type RowErrors = Partial<Record<Field, string>>;

function InputLabel({ id, label, inferred, error, hint, children }: { id: string; label: string; inferred?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return <div className="field">
    <label htmlFor={id}>{label} {inferred && <span className="inferred">Inferred</span>}</label>
    {children}
    {(error || hint) && <span className={error ? 'field-error' : 'field-hint'} id={`${id}-note`}>{error || hint}</span>}
  </div>;
}

function WorkloadRow({ row, position, errors, onChange, remove }: { row: Row; position: number; errors?: RowErrors; onChange: (draft: Draft) => void; remove?: () => void }) {
  const { key, draft } = row;
  const model = modelsById.get(draft.modelId);
  const prefix = `work-${key}`;
  const id = (field: string) => `${prefix}-${field}`;
  const change = <T extends Field,>(field: T, value: Draft[T]) => onChange({ ...draft, [field]: value, inferred: draft.inferred.filter((item) => item !== field) });
  const children = (field: Field, text: string, element: ReactNode, hint?: string) => <InputLabel
    id={id(field)} label={text} error={errors?.[field]} inferred={draft.inferred.includes(field)} hint={hint}>{element}</InputLabel>;

  function shared(field: Field, hint?: string) {
    return { id: id(field), value: draft[field], required: true, 'aria-invalid': Boolean(errors?.[field]),
      'aria-describedby': errors?.[field] || hint ? `${id(field)}-note` : undefined };
  }

  function numeric(field: 'requests' | 'inputTokens' | 'outputTokens' | 'prefixPercent' | 'batchPercent', text: string, min: number, max: number, placeholder: string, hint?: string) {
    const percent = field.endsWith('Percent');
    return children(field, text, <div className="field-control">
      <input {...shared(field, hint)} type="number" inputMode={percent ? 'decimal' : 'numeric'} step={percent ? 'any' : 1} min={min} max={max} placeholder={placeholder}
        onChange={(event) => change(field, event.target.value)} />{percent && <span aria-hidden="true">%</span>}
    </div>, hint);
  }

  function select<T extends 'task' | 'quality'>(field: T, text: string, options: Record<string, string>) {
    return children(field, text, <div className="select-wrap"><select {...shared(field)} onChange={(event) => change(field, event.target.value as Draft[T])}>
      <option value="">Choose {field === 'task' ? 'a task' : 'a quality floor'}</option>
      {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select><ChevronDown aria-hidden="true" size={15} /></div>);
  }

  return <fieldset className="workload-row" aria-labelledby={`${prefix}-legend`}>
    <div className="row-heading"><div className="flex items-center gap-2.5"><span className="index-icon" aria-hidden="true">{String(position + 1).padStart(2, '0')}</span><h3 id={`${prefix}-legend`}>Workload {position + 1}</h3></div>
      {remove && <button type="button" className="icon-button" aria-label={`Remove workload ${position + 1}`} onClick={remove}><Trash2 size={17} aria-hidden="true" /></button>}
    </div>
    <div className="grid gap-4 p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_1.35fr]">
        <InputLabel id={id('provider')} label="Current provider"><div className="select-wrap">
          <select id={id('provider')} value={model?.provider ?? ''} onChange={(event) => change('modelId', catalog.find((item) => item.provider === event.target.value)?.id ?? '')}>
            <option value="">Choose a provider</option>{Object.entries(providers).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select><ChevronDown aria-hidden="true" size={15} /></div></InputLabel>
        {children('modelId', 'Current model', <div className="select-wrap"><select {...shared('modelId')} onChange={(event) => change('modelId', event.target.value)}>
          <option value="">Choose a model</option>
          {(model ? [model.provider] : Object.keys(providers) as Provider[]).map((provider) => <optgroup key={provider} label={providers[provider]}>
            {catalog.filter((item) => item.provider === provider).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.slot}</option>)}
          </optgroup>)}
        </select><ChevronDown aria-hidden="true" size={15} /></div>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {numeric('requests', 'Requests / month', 1, 100_000_000, '40,000')}
        {numeric('inputTokens', 'Avg. input tokens', 1, 1_048_576, '1,500')}
        {numeric('outputTokens', 'Avg. output tokens', 0, 393_216, '300')}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{select('task', 'Task type', tasks)}{select('quality', 'Quality requirement', qualities)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {numeric('prefixPercent', 'Repeated input prefix', 0, 100, '0', 'Identical tokens at the start of each prompt.')}
        {numeric('batchPercent', 'Batchable requests', 0, 100, '0', 'Requests that can wait up to 24 hours.')}
      </div>
    </div>
  </fieldset>;
}

function ExampleCard({ load }: { load: () => void }) {
  const report = analyze(example);
  return <aside className="example-card" aria-label="Example report preview">
    <div className="example-top"><span className="example-icon"><Calculator size={17} aria-hidden="true" /></span><span>Example report</span><span className="example-unit">USD / MO</span></div>
    <div className="example-content">
      <p className="example-caption">Estimated monthly savings</p><p className="example-amount">{money(report.monthly)}</p>
      <div className="example-chart" aria-label={`Current ${money(report.current)} and optimized ${money(report.optimized)} monthly`}>
        <div><span>Current spend</span><strong>{money(report.current)}</strong></div><div className="example-track"><span /></div>
        <div><span>Optimized spend</span><strong>{money(report.optimized)}</strong></div><div className="example-track optimized"><span style={{ width: `${100 * report.optimized / report.current}%` }} /></div>
      </div>
      <button type="button" className="example-link" onClick={load}>Try this example <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  </aside>;
}

export function Workspace({ bookingLink }: { bookingLink?: string }) {
  const [rows, setRows] = useState<Row[]>([{ key: 1, draft: emptyDraft }]);
  const [ready, setReady] = useState(false);
  const [description, setDescription] = useState('');
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [intakeMessage, setIntakeMessage] = useState('');
  const [intakeFailed, setIntakeFailed] = useState(false);
  const [errors, setErrors] = useState<Record<number, RowErrors>>({});
  const [result, setResult] = useState<Report | null>(null);
  const nextKey = useRef(2);
  const intakeSequence = useRef(0);

  useLayoutEffect(() => {
    if (!result) return;
    document.getElementById('report-title')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [result]);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const stored = localStorage.getItem(storageKey);
        if (!stored) return;
        const { savedDraftSchema } = await import('@/lib/workload');
        const saved = savedDraftSchema.safeParse(JSON.parse(stored));
        if (active && saved.success) {
          const restored = saved.data.map((draft) => ({ key: nextKey.current++, draft }));
          setRows((current) => current.length === 1 && current[0].draft === emptyDraft ? restored : current);
        }
      } catch { /* Storage may be disabled. The form still works. */ }
      finally { if (active) setReady(true); }
    }
    void restore();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(rows.map(({ draft }) => draft))); }
    catch { /* Storage may be disabled. The form still works. */ }
  }, [ready, rows]);

  function focus(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function replace(drafts: Draft[]) {
    setRows(drafts.map((draft) => ({ key: nextKey.current++, draft })));
    setErrors({});
  }

  function loadExample() {
    intakeSequence.current += 1;
    setIntakeBusy(false);
    setIntakeMessage('Example loaded. Review the two workloads and run the estimate.');
    setIntakeFailed(false);
    replace(example.map(toDraft));
    focus('manual-title');
  }

  async function extract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sequence = ++intakeSequence.current;
    setIntakeBusy(true);
    setIntakeFailed(false);
    setIntakeMessage('');
    try {
      const response = await fetch('/api/intake', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }), signal: AbortSignal.timeout(23_000) });
      const body = await response.json();
      if (intakeSequence.current !== sequence) return;
      if (!response.ok) throw new Error(typeof body.message === 'string' ? body.message : 'AI intake is unavailable. Continue manually.');
      const { intakeSchema } = await import('@/lib/workload');
      if (intakeSequence.current !== sequence) return;
      const parsed = intakeSchema.safeParse(body);
      if (!parsed.success) throw new Error('AI could not extract usable fields. Continue manually.');
      replace(parsed.data.lines.map(toDraft));
      setIntakeMessage('Review the extracted values. Check any Inferred flags and fill in empty fields before calculating.');
    } catch (error) {
      if (intakeSequence.current !== sequence) return;
      setIntakeFailed(true);
      setIntakeMessage(error instanceof Error && error.name === 'Error' ? error.message : 'AI intake timed out or lost connection. Continue manually below.');
    } finally {
      if (intakeSequence.current === sequence) {
        setIntakeBusy(false);
        focus('manual-title');
      }
    }
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { reportInputSchema } = await import('@/lib/workload');
    const validated = reportInputSchema.safeParse({ lines: rows.map(({ draft }) => readDraft(draft)) });
    if (!validated.success) {
      const issues: Record<number, RowErrors> = {};
      for (const issue of validated.error.issues) {
        const index = Number(issue.path[1]);
        const field = issue.path[2] as Field;
        const row = rows[index];
        if (row && field) (issues[row.key] ??= {})[field] = issue.code === 'custom' ? issue.message : 'Check this value.';
      }
      setErrors(issues);
      const [first, fields] = Object.entries(issues)[0] ?? [];
      if (first && fields) focus(`work-${first}-${Object.keys(fields)[0]}`);
      return;
    }
    setErrors({});
    setResult(analyze(validated.data.lines));
  }

  if (result) return <div className="site-width report-shell" id="workspace">
    <button className="back-link" type="button" onClick={() => { setResult(null); focus('manual-title'); }}><ArrowLeft size={17} aria-hidden="true" /> Edit workload</button>
    <ReportBody report={result} />
    <ReportActions report={result} bookingLink={bookingLink} />
  </div>;

  return <>
    <section className="hero"><div className="site-width hero-layout">
      <div className="hero-copy">
        <p className="eyebrow hero-eyebrow"><span /> LLM COST OPTIMIZER</p>
        <h1>Spend less on<br className="hidden sm:block" /> your <em>LLM stack.</em></h1>
        <p>Get a cost breakdown for your AI workloads and see how much you could save with cheaper models, caching, batching and routing.</p>
        <div className="flex flex-wrap items-center gap-4"><a className="button button-primary" href="#workspace">Calculate my savings <ArrowDown size={17} aria-hidden="true" /></a>
          <span className="trust-note"><ShieldCheck size={16} aria-hidden="true" /> Free · No login</span></div>
      </div>
      <ExampleCard load={loadExample} />
    </div></section>
    <section className="site-width workspace" id="workspace" aria-labelledby="workspace-title">
      <div className="workspace-heading"><div><p className="eyebrow">Calculator</p><h2 id="workspace-title">Build your workload</h2></div><span className="catalog-date"><span /> Prices checked {catalogDate}</span></div>
      <div className="workspace-layout">
        <div className="grid content-start gap-4 min-w-0">
          <form className="panel intake-panel" onSubmit={extract} aria-labelledby="intake-title">
            <div className="flex items-start gap-3"><span className="section-icon purple-icon"><Sparkles size={20} aria-hidden="true" /></span><div>
              <h3 id="intake-title">Describe your workload</h3><p className="muted text-sm">Optional. AI can fill in the form for you to review.</p>
            </div></div>
            <label className="sr-only" htmlFor="description">Workload description</label>
            <textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} required minLength={12} maxLength={MAX_DESCRIPTION}
              placeholder="Example: Our support bot uses GPT-6.3 Astra for 40,000 chats a month. Each call has about 2,000 input tokens and 350 output tokens…" aria-describedby="intake-hint" />
            <div className="intake-actions"><small id="intake-hint">Avoid secrets and customer data. Successful extraction replaces the form below.</small>
              <button className="button button-soft button-small" disabled={intakeBusy || description.trim().length < 12} type="submit"><Sparkles size={15} aria-hidden="true" /> {intakeBusy ? 'Extracting…' : 'Extract fields'}</button></div>
          </form>
          <form className="panel manual-panel" onSubmit={calculate} aria-labelledby="manual-title">
            <div className="manual-heading"><div className="flex gap-3 items-start"><span className="section-icon neutral-icon"><Layers2 size={20} aria-hidden="true" /></span><div>
              <h3 id="manual-title" tabIndex={-1}>Workload details</h3><p className="muted text-sm">One line for each task or model you use.</p></div></div>
              <span className="row-count">{rows.length} / {MAX_LINES} lines</span>
            </div>
            <div aria-live="polite">{intakeMessage && <p className={intakeFailed ? 'notice notice-warm' : 'notice'}>{intakeMessage}</p>}</div>
            <div className="grid gap-3">{rows.map((row, index) => <WorkloadRow row={row} key={row.key} position={index} errors={errors[row.key]}
              onChange={(draft) => setRows((previous) => previous.map((item) => item.key === row.key ? { ...item, draft } : item))}
              remove={rows.length > 1 ? () => { setRows((previous) => previous.filter((item) => item.key !== row.key)); focus('add-workload'); } : undefined} />)}</div>
            <div className="form-actions">
              <button className="button button-outline" id="add-workload" disabled={rows.length >= MAX_LINES} type="button" onClick={() => {
                const key = nextKey.current++;
                setRows([...rows, { key, draft: emptyDraft }]); focus(`work-${key}-provider`);
              }}><Plus size={17} aria-hidden="true" /> Add workload</button>
              <button className="button button-primary" disabled={intakeBusy} type="submit">Calculate savings <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
          </form>
        </div>
        <aside className="grid content-start gap-4" aria-label="Calculator help">
          <div className="panel side-panel"><h3><FileText size={18} aria-hidden="true" /> What’s in the report</h3>
            <ul><li>Monthly spend and annual savings</li><li>Three model options per workload</li><li>Savings from each pricing lever</li><li>A link you can share with your team</li></ul></div>
          <div className="panel side-panel"><h3><CircleHelp size={18} aria-hidden="true" /> Where to find token counts</h3>
            <p>Use your API dashboard or logs. Divide total input and output tokens by the number of requests for the same period.</p>
            <a href="#methodology" className="text-link">See the methodology <ArrowRight size={15} aria-hidden="true" /></a></div>
        </aside>
      </div>
    </section>
  </>;
}
