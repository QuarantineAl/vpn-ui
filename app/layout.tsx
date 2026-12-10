import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { AppProvider } from '../components/AppProvider';
import './globals.css';

export const metadata = { title: 'VPN' };

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <div className="app">{children}</div>
        </AppProvider>
      </body>
    </html>
  );
}
