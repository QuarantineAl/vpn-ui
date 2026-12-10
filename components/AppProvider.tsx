'use client';
// The toolkit's theme. Pinned to light for now; dark mode is a later follow-up.
// A client component, because the toolkit can't be imported from server components.
import type { ReactNode } from 'react';
import { Provider } from '@quarantineal/ui';

export function AppProvider({ children }: { children: ReactNode }) {
  return <Provider defaultTheme="light">{children}</Provider>;
}
