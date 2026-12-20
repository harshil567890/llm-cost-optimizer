'use client';

import Link from 'next/link';

export default function ReportError({ reset }: { reset: () => void }) {
  return <div className="site-width missing"><h1>Report temporarily unavailable</h1><p>Try opening the report again in a moment.</p><button type="button" className="button button-primary" onClick={reset}>Try again</button>{' '}<Link className="button button-outline" href="/#workspace">Open the calculator</Link></div>;
}
