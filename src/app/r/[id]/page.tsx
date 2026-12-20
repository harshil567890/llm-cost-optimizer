import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ReportBody } from '@/components/report';
import { ReportActions } from '@/components/report-actions';
import { money } from '@/lib/display';
import { config } from '@/server/config';
import { getReport } from '@/server/db';

type Props = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return { title: 'Report not found', robots: { index: false, follow: false } };
  const title = `${money(report.monthly)} / month in modeled LLM savings`;
  const description = `See where the savings come from across ${report.details.length} ${report.details.length === 1 ? 'workload' : 'workloads'}.`;
  const image = { url: `/r/${id}/card`, width: 1200, height: 630, alt: `${title} on Tokenbill` };
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { title, description, siteName: 'Tokenbill', type: 'website', url: `/r/${id}`, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function SharedReport({ params }: Props) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();
  return <div className="site-width report-shell"><Link className="back-link" href="/#workspace"><ArrowLeft size={17} aria-hidden="true" /> Run your own estimate</Link>
    <ReportBody report={report} shared /><ReportActions report={report} id={id} bookingLink={config().bookingLink} />
  </div>;
}
