'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Copy, Link2, Mail } from 'lucide-react';
import { highSavings, lowSavings, type Report } from '@/lib/engine';
import { spendBands, type LeadIntent } from '@/lib/leads';

type PublicLink = { id: string; path: string };

async function send(path: string, payload: unknown) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(24_000) });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'Could not complete this request.');
  return result;
}

export function ReportActions({ report, id, bookingLink }: { report: Report; id?: string; bookingLink?: string }) {
  const [link, setLink] = useState<PublicLink | null>(id ? { id, path: `/r/${id}` } : null);
  const [absolute, setAbsolute] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [leadStatus, setLeadStatus] = useState('');
  const [leadBusy, setLeadBusy] = useState(false);
  const pending = useRef<Promise<PublicLink> | null>(null);
  const low = report.monthly < lowSavings;
  const high = report.monthly > highSavings;

  async function publicLink() {
    if (link) return link;
    pending.current ??= send('/api/reports', { lines: report.details.map(({ line }) => line) });
    try {
      const created = await pending.current;
      setLink(created);
      setAbsolute(new URL(created.path, location.origin).href);
      return created;
    } finally {
      pending.current = null;
    }
  }

  async function copyLink() {
    setShareStatus('');
    setShareBusy(true);
    try {
      const published = await publicLink();
      const url = new URL(published.path, location.origin).href;
      setAbsolute(url);
      try {
        await navigator.clipboard.writeText(url);
        setShareStatus('Link copied.');
      } catch {
        setShareStatus('Link ready. Select and copy it below.');
      }
    } catch (error) {
      setShareStatus(error instanceof Error ? error.message : 'Could not create the report link.');
    } finally {
      setShareBusy(false);
    }
  }

  async function saveLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setLeadStatus('');
    setLeadBusy(true);
    try {
      const published = await publicLink();
      const result = await send('/api/leads', {
        reportId: published.id, email: String(fields.get('email') ?? '').trim(), company: fields.get('company') ?? '',
        role: fields.get('role') ?? '', spendBand: fields.get('spendBand') ?? '', intent: fields.get('intent') as LeadIntent,
      });
      setAbsolute(new URL(published.path, location.origin).href);
      if (result.delivery === 'accepted') setLeadStatus('Saved. The report email was accepted for delivery.');
      else if (result.delivery === 'unavailable') setLeadStatus('Saved. Email delivery is unavailable here. Copy the report link above.');
      else if (result.delivery === 'test_recipient_only') setLeadStatus('Saved. The Resend test sender can only email the address registered on your Resend account. Use that address or copy the report link above.');
      else if (result.delivery === 'brevo_auth_failed') setLeadStatus('Saved. Brevo rejected the credentials. Check that BREVO_API_KEY is an API key with account access. Copy the report link above.');
      else if (result.delivery === 'brevo_free_plan_required') setLeadStatus('Saved. Email is paused because the app could not verify a Brevo Free plan. Copy the report link above.');
      else if (result.delivery === 'brevo_quota') setLeadStatus('Saved. Brevo reached an email or request limit. Copy the report link above or try again later.');
      else setLeadStatus('Saved. Email delivery could not be confirmed. Copy the report link or try again.');
    } catch (error) {
      setLeadStatus(error instanceof Error ? error.message : 'Could not save your report right now.');
    } finally {
      setLeadBusy(false);
    }
  }

  return <section className="actions-grid" id="save-report" aria-label="Share or save your report">
    <div className="panel action-panel"><div className="report-panel-heading"><span className="section-icon purple-icon"><Link2 size={19} aria-hidden="true" /></span><h2>Share this estimate</h2></div>
      <p>Anyone with the link can see models, usage and savings. Contact details stay private.</p>
      <button className="button button-outline" disabled={shareBusy} type="button" onClick={copyLink}><Copy size={17} aria-hidden="true" /> {shareBusy ? 'Creating link…' : link ? 'Copy report link' : 'Create share link'}</button>
      {absolute && <div className="field mt-3"><label htmlFor="share-url">Public report URL</label><input id="share-url" value={absolute} readOnly onFocus={(event) => event.target.select()} />
        {!id && <a className="text-link" href={link?.path} target="_blank" rel="noreferrer">Open shared report <ArrowRight size={15} aria-hidden="true" /></a>}</div>}
      <p className="status-text" role="status">{shareStatus}</p>
    </div>
    <div className="panel action-panel"><div className="report-panel-heading"><span className="section-icon neutral-icon"><Mail size={19} aria-hidden="true" /></span><h2>{low ? 'Get price-drop updates' : high ? 'Save your report or talk to Meterline' : 'Email me this report'}</h2></div>
      {bookingLink && high && <a className="text-link" href={bookingLink} target="_blank" rel="noreferrer">Book a Meterline call <ArrowRight size={15} aria-hidden="true" /></a>}
      <p>{low ? 'Tell me when prices drop for my stack. We’ll save your interest and email a link to this estimate.' : 'Enter your email to receive a link. We’ll also create a share link if you haven’t made one yet.'}</p>
      <form className="grid gap-3" onSubmit={saveLead}>
        <div className="field"><label htmlFor="lead-email">Email address</label><input id="lead-email" name="email" type="email" autoComplete="email" placeholder="you@company.com" maxLength={254} required /></div>
        <details className="lead-optional"><summary>Add company details (optional)</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="field"><label htmlFor="lead-company">Company</label><input id="lead-company" name="company" autoComplete="organization" maxLength={100} /></div>
          <div className="field"><label htmlFor="lead-role">Role</label><input id="lead-role" name="role" autoComplete="organization-title" maxLength={80} /></div>
          <div className="field sm:col-span-2"><label htmlFor="lead-spend">Monthly LLM spend</label><select id="lead-spend" name="spendBand"><option value="">Choose a range</option>{Object.entries(spendBands).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
        </div></details>
        {high && <div className="field"><label htmlFor="lead-intent">I’d like to</label><select id="lead-intent" name="intent"><option value="report">Email the report</option><option value="call">Request a Meterline call and email the report</option></select></div>}
        {!high && <input type="hidden" name="intent" value={low ? 'alerts' : 'report'} />}
        <button className="button button-primary justify-self-start" type="submit" disabled={leadBusy}>{leadBusy ? 'Saving…' : low ? 'Sign up for price drops' : 'Save and email report'} <ArrowRight size={17} aria-hidden="true" /></button>
        <p className="status-text" role="status">{leadStatus}</p>
      </form>
    </div>
  </section>;
}
