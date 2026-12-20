import { ArrowUpRight, ChartNoAxesColumnIncreasing } from 'lucide-react';
import Link from 'next/link';
import { catalogDate } from '@/lib/catalog';

export function Header() {
  return <header className="site-header">
    <div className="site-width flex min-h-17 items-center justify-between gap-4">
      <Link className="brand" href="/" prefetch={false} aria-label="Tokenbill home"><span><ChartNoAxesColumnIncreasing size={19} aria-hidden="true" /></span>Tokenbill<span className="brand-period">.</span></Link>
      <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-6">
        <Link className="nav-link hidden sm:inline" href="/#methodology" prefetch={false}>Methodology</Link>
        <Link className="nav-link" href="/#faq" prefetch={false}>FAQ</Link>
        <Link className="button button-outline button-small" href="/#workspace" prefetch={false}>Calculator <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </nav>
    </div>
  </header>;
}

export function Methodology() {
  return <section className="site-width bottom-section" id="methodology" aria-labelledby="method-title">
    <p className="eyebrow">Behind the estimate</p>
    <h2 id="method-title">How the math works</h2>
    <div className="mt-5 grid gap-3 md:grid-cols-3">
      <article className="panel mini-panel"><h3>Price the baseline</h3><p>Multiply monthly requests by the average token counts and the current model’s published text rates.</p></article>
      <article className="panel mini-panel"><h3>Compare traffic plans</h3><p>Compare keeping the model, switching the full line and routing a screened 25% of easy requests. Batch eligible traffic first, then price the reusable prefix on remaining traffic.</p></article>
      <article className="panel mini-panel"><h3>Show what changes</h3><p>Separate the estimate from Meterline’s hypothetical capacity discount. The report records its price date and links to provider rates.</p></article>
    </div>
  </section>;
}

const questions = [
  ['Is my data stored?', 'Your workload fields stay in this browser until you create a share link or email a report. Anyone with the link can see models, volume and savings. Contact details are stored separately. Text you submit for AI intake goes to the configured provider, Google Gemini or OpenAI, for extraction. Leave customer data and secrets out of the description.'],
  ['How accurate is this?', 'Tokenbill uses published USD text prices and the averages you enter. Reasoning tokens, cache hit rate, request lengths, discounts and tool fees can change the actual bill. Use typical billable token counts and check the estimate against invoice data.'],
  ['How do I find average token counts?', 'Use input and output token totals from your provider dashboard or request logs. Divide each total by the number of completed requests for the same workload and time period.'],
  ['Will the cheaper model match my results?', 'The tiers screen potential replacements using public model documentation and benchmark evidence. Test shortlisted models against your own prompts, quality criteria and latency needs before switching.'],
  ['Can I calculate without AI?', 'Yes. Enter your workload manually. Both input methods use the same calculator, which runs in your browser.'],
];

export function FAQ() {
  return <section className="site-width bottom-section" id="faq" aria-labelledby="faq-title">
    <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
      <div><p className="eyebrow">FAQ</p><h2 id="faq-title">Before you run the numbers</h2></div>
      <div className="panel divide-y divide-line">{questions.map(([question, answer]) => <details key={question} className="faq-item">
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </div>
  </section>;
}

export function Footer() {
  return <footer className="site-footer"><div className="site-width flex flex-wrap items-center justify-between gap-3">
    <span><strong>Tokenbill.</strong> An LLM cost calculator for Meterline.</span><span>Catalog checked {catalogDate} · USD</span>
  </div></footer>;
}
