'use client';
// Keeps the Profiles page live: asks the server for fresh data every
// REFRESH_MS while the tab is visible, and right away when it comes back into
// view. router.refresh() re-renders the server components in place (no
// reload, scroll and focus kept), so who's connected and whether the VPN is
// on stay current without touching the browser's refresh button.
//
// Only for pages that are safe to redraw: never /new, which shows a private
// key once.
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const REFRESH_MS = 10_000;

export function AutoRefresh({ everyMs = REFRESH_MS }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const visible = () => document.visibilityState === 'visible';
    const timer = setInterval(() => {
      if (visible()) router.refresh();
    }, everyMs);
    const onVisibility = () => {
      if (visible()) router.refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [router, everyMs]);
  return null;
}
