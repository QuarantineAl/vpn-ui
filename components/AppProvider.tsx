'use client';
// The toolkit's theme. It follows the phone's or computer's light/dark setting.
// A client component, because the toolkit can't be imported from server components.
import type { ReactNode } from 'react';
import { Provider } from '@quarantineal/ui';

export function AppProvider({ children }: { children: ReactNode }) {
  return <Provider>{children}</Provider>;
}
