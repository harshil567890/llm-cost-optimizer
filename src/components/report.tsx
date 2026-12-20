import { ArrowDownRight, ArrowUpRight, ChartNoAxesColumnIncreasing, CircleHelp, Layers2 } from 'lucide-react';
import { cacheHitShare, committedDiscount, highSavings, leverNames, lowSavings, routingShare, type Lever, type Report } from '@/lib/engine';
import { integer, money } from '@/lib/display';
import { qualities, tasks } from '@/lib/workload-fields';

const levers: Lever[] = ['downgrade', 'routing', 'batch', 'caching'];

function SavingsChart({ report }: { report: Report }) {
  return <section className="panel chart-panel" aria-labelledby="chart-title">
    <div className="report-panel-heading"><span className="section-icon purple-icon"><ChartNoAxesColumnIncreasing size={20} aria-hidden="true" /></span>
      <div><h2 id="chart-title">What drives the savings</h2><p className="muted text-sm">Monthly contribution after accounting for overlap.</p></div></div>
    <figure>
      <ul className="savings-chart">{levers.map((lever) => <li key={lever}>
        <span>{leverNames[lever]}</span><span aria-hidden="true" className="chart-track"><span className={`chart-fill ${lever}`} style={{ width: `${report.monthly ? 100 * report.contributions[lever] / report.monthly : 0}%` }} /></span>
        <strong>{money(report.contributions[lever])}</strong>
      </li>)}</ul>
      <figcaption className="muted text-xs">Bar lengths show each lever’s share of total monthly savings.</figcaption>
    </figure>
  </section>;
}

function LineDetail({ detail, index }: { detail: Report['details'][number]; index: number }) {
  const { line, current, currentCost, change, reason, optimized, options, savings, scenarios } = detail;
  return <article className="panel line-report" aria-labelledby={`line-${index}`}>
    <div className="line-banner"><div className="flex gap-3 items-center"><span className="index-icon" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div>
      <h3 id={`line-${index}`}>{tasks[line.task]}</h3><p className="muted text-sm">{integer(line.requests)} requests / month · {qualities[line.quality]}</p>
    </div></div><span className="savings-pill">{money(savings)} saved / mo</span></div>
    <div className="line-body">
      <div className="line-transition"><div><span>Current model</span><strong>{current.name}</strong><p>{money(currentCost)} / month</p></div>
        <ArrowDownRight className="line-arrow" size={21} aria-hidden="true" /><div><span>Recommendation</span><strong>{change}</strong><p>{money(optimized)} / month</p></div></div>
      <p className="line-reason">{reason}</p>
      <p className="line-volume">{integer(line.inputTokens)} input · {integer(line.outputTokens)} output tokens/request · {line.prefixPercent}% repeated prefix · {line.batchPercent}% batchable</p>
      <h4>Top models for this workload</h4>
      <p className="muted text-xs">Ranked by on-demand monthly cost, before cache and batch discounts.</p>
      {options.length ? <div className="model-table-wrap"><table className="model-table">
        <thead><tr><th scope="col">Model</th><th scope="col">Tier</th><th scope="col">Monthly</th><th scope="col">Trade-off</th></tr></thead>
        <tbody>{options.map((option) => <tr key={option.id}>
          <th scope="row"><a href={option.source} className="source-link" target="_blank" rel="noreferrer">{option.name} <ArrowUpRight size={13} aria-hidden="true" /></a><span>{option.provider}</span></th>
          <td data-label="Tier"><span className="tier-pill">{option.tier}</span></td><td data-label="Monthly" className="tabular-nums font-semibold">{money(option.cost)}</td><td data-label="Trade-off">{option.note}</td>
        </tr>)}</tbody>
      </table></div> : <p className="notice notice-warm">No catalog model meets both this quality floor and these token limits.</p>}
      {options.length > 0 && options.length < 3 && <p className="muted text-xs mt-2">Only {options.length} {options.length === 1 ? 'model matches' : 'models match'} your quality and token limits.</p>}
      <details className="line-scenarios"><summary>Compare pricing scenarios</summary><dl>
        <div><dt>Keep {current.name}</dt><dd>{money(scenarios.keep)} / mo</dd></div>
        <div><dt>{scenarios.downgrade ? `Switch to ${scenarios.downgrade.model.name}` : 'Switch the full workload'}</dt><dd>{scenarios.downgrade ? `${money(scenarios.downgrade.cost)} / mo` : 'No cheaper qualifying replacement'}</dd></div>
        <div><dt>{scenarios.routing ? `Route 25% to ${scenarios.routing.model.name}` : 'Route an easy subset'}</dt><dd>{scenarios.routing ? `${money(scenarios.routing.cost)} / mo` : 'No eligible, cheaper routing path'}</dd></div>
      </dl><p>Each scenario includes its eligible batch and cache savings. <a href={current.source} target="_blank" rel="noreferrer">View current model pricing</a>.</p></details>
    </div>
  </article>;
}

export function ReportBody({ report, shared = false }: { report: Report; shared?: boolean }) {
  const percentage = report.current ? Math.min(100, 100 * report.monthly / report.current) : 0;
  return <>
    <div className="report-heading"><div><p className="eyebrow">{shared ? 'Shared estimate' : 'Cost estimate'}</p><h1 id="report-title" tabIndex={-1}>Your savings report</h1>
      <p>{report.details.length} {report.details.length === 1 ? 'workload' : 'workloads'} · USD · Prices checked {report.pricingDate}</p></div>
      <span className="report-percent"><ArrowDownRight size={17} aria-hidden="true" /> {percentage.toFixed(1)}% lower estimated spend</span></div>
    <dl className="report-kpis">
      <div className="panel kpi"><dt>Current monthly spend</dt><dd>{money(report.current)}<small>Published on-demand rates</small></dd></div>
      <div className="panel kpi"><dt>Optimized monthly spend</dt><dd>{money(report.optimized)}<small>{money(report.monthly)} saved each month</small></dd></div>
      <div className="panel kpi kpi-emphasis"><dt>Estimated annual savings</dt><dd>{money(report.annual)}<small>At the same monthly usage</small></dd></div>
    </dl>
    {report.monthly < lowSavings && <p className="notice low-savings">{report.monthly < 0.01 ? 'Your current setup has no material modeled savings.' : 'We found less than $50 per month in modeled savings.'} A provider migration may be hard to justify at this volume.</p>}
    <div className="report-analytics">
      <SavingsChart report={report} />
      <section className={report.monthly > highSavings ? 'commit-card commit-featured' : 'panel commit-card'} aria-labelledby="commit-title">
        <p className="eyebrow">Meterline capacity scenario</p><h2 id="commit-title">{money(report.committed)} <span>more / month</span></h2>
        <p>Assumes {committedDiscount * 100}% off eligible real-time list-priced tokens after model, batch and cache changes.</p>
        <p>With commitment, estimated spend falls to <strong>{money(report.optimized - report.committed)} / month</strong>. This scenario is excluded from the headline estimate.</p>
        {report.monthly > highSavings && <a className="commit-link" href="#save-report">Talk to Meterline <ArrowUpRight size={16} aria-hidden="true" /></a>}
      </section>
    </div>
    <section className="report-breakdown" aria-labelledby="workloads-title"><div className="report-panel-heading mb-4"><span className="section-icon neutral-icon"><Layers2 size={20} aria-hidden="true" /></span>
      <div><h2 id="workloads-title">Workload breakdown</h2><p className="muted text-sm">Recommendations and alternatives for each line.</p></div></div>
      <div className="grid gap-4">{report.details.map((detail, index) => <LineDetail key={index} detail={detail} index={index} />)}</div>
    </section>
    <details className="panel report-assumptions"><summary><CircleHelp size={19} aria-hidden="true" /> Assumptions and order</summary>
      <ol>
        <li>Start with standard list prices for every request. Enter billable output including reasoning. DeepSeek direct uses peak prices. Taxes, tool calls, tokens that change with the new model and existing discounts are outside the baseline.</li>
        <li>Compare keeping the current model, switching to the lowest-list-cost qualifying alternative and routing {routingShare * 100}% to a smaller model. Routing assumes an evaluator can identify a quarter of bounded chat, classification, summary or RAG requests as easy. Strict frontier and complex coding or agent lines stay unrouted. The winning plan uses one model strategy.</li>
        <li>Send the declared delay-tolerant share to supported batch APIs. Apply cache only to each selected model’s remaining real-time traffic. Assume {cacheHitShare * 100}% of eligible repeated prefix tokens are hits, and price the other {100 - cacheHitShare * 100}% as writes or misses. Cache thresholds, block rounding and the same token averages apply per traffic share.</li>
        <li>Apply the fictional capacity discount only to residual standard real-time input and output. Exclude batch tokens and the whole cache-priced prefix. Annual savings are monthly savings times twelve.</li>
      </ol>
    </details>
  </>;
}
