import type { Metadata } from 'next';
import { Footer, Header } from '@/components/site';
import { config } from '@/server/config';
import './globals.css';

const appUrl = config().appUrl;
export const metadata: Metadata = {
  title: { default: 'Tokenbill · LLM Cost Optimizer', template: '%s · Tokenbill' },
  description: 'Estimate how much your LLM workloads could save with cheaper models, prompt caching, batching and routing.',
  ...(appUrl ? { metadataBase: new URL(appUrl) } : {}),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a href="#main-content" className="skip-link">Skip to content</a><Header />
    <main id="main-content">{children}</main><Footer />
  </body></html>;
}
