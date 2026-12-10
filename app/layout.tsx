import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { headers } from 'next/headers';
import { AppBar } from '../components/AppBar';
import { AppProvider } from '../components/AppProvider';
import { endpointHost } from '../lib/format';
import { currentEmail } from '../lib/identity';
import { getStatusOnce } from '../lib/status';
import './globals.css';

export const metadata = { title: 'VPN' };

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Light or dark follows the browser; see app/globals.css.
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#171614' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const email = currentEmail(await headers());
  // The bar shows the server's address. If the engine is down, the page says so; the bar just leaves it out.
  let host = '';
  if (email) {
    try {
      host = endpointHost((await getStatusOnce()).endpoint);
    } catch {
      host = '';
    }
  }
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <div className="app">
            <AppBar email={email} host={host} />
            {children}
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
