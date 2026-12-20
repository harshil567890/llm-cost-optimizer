import { ImageResponse } from 'next/og';
import { money } from '@/lib/display';
import { getReport } from '@/server/db';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const report = await getReport((await params).id);
  if (!report) return new Response('Report not found', { status: 404 });
  return new ImageResponse(<div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: '#171329', color: 'white', padding: 65 }}>
    <div style={{ display: 'flex', alignItems: 'center', fontSize: 36, gap: 16 }}><span style={{ display: 'flex', alignItems: 'flex-end', gap: 4, padding: 10, background: '#6e45ec', borderRadius: 12 }}>
      <span style={{ width: 5, height: 10, background: 'white' }} /><span style={{ width: 5, height: 16, background: 'white' }} /><span style={{ width: 5, height: 23, background: 'white' }} />
    </span>Tokenbill.</div>
    <div style={{ display: 'flex', fontSize: 25, color: '#d5c8ff', marginTop: 78 }}>LLM COST ESTIMATE</div>
    <div style={{ display: 'flex', fontSize: 94, letterSpacing: -4, marginTop: 8 }}>{money(report.monthly)}</div>
    <div style={{ display: 'flex', fontSize: 36 }}>Estimated monthly savings</div>
    <div style={{ display: 'flex', marginTop: 50, fontSize: 23, color: '#d5c8ff' }}>{report.details.length} {report.details.length === 1 ? 'workload' : 'workloads'} · USD · {report.pricingDate}</div>
  </div>, { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
