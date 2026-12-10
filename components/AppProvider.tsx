'use client';
// The toolkit's Provider. No toolkit component is drawn on these pages any
// more, and our CSS sets every color variable itself, light or dark from the
// browser setting (app/globals.css). The Provider's light theme only puts
// variables on a wrapper, which ours override on .app, so nothing flashes.
// We pin it to light so it doesn't re-render after loading to match the system.
// A client component, because the toolkit can't be imported from server components.
import type { ReactNode } from 'react';
import { Provider } from '@quarantineal/ui';

export function AppProvider({ children }: { children: ReactNode }) {
  return <Provider defaultTheme="light">{children}</Provider>;
}
