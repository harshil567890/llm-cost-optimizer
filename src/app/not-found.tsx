import Link from 'next/link';

export default function NotFound() {
  return <div className="site-width missing"><h1>Report not found</h1><p>Check the link or calculate a new estimate.</p><Link className="button button-primary" href="/#workspace">Open the calculator</Link></div>;
}
