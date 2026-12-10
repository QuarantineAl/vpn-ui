// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const { AutoRefresh, REFRESH_MS } = await import('../components/AutoRefresh');

let visibility: DocumentVisibilityState = 'visible';
beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockReset();
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const setVisibility = (v: DocumentVisibilityState) => {
  visibility = v;
  document.dispatchEvent(new Event('visibilitychange'));
};

test('refreshes every REFRESH_MS while visible', () => {
  render(<AutoRefresh />);
  expect(refresh).not.toHaveBeenCalled();
  vi.advanceTimersByTime(REFRESH_MS);
  expect(refresh).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(REFRESH_MS * 2);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test('stays quiet in a hidden tab, and catches up when it comes back', () => {
  render(<AutoRefresh />);
  setVisibility('hidden');
  vi.advanceTimersByTime(REFRESH_MS * 5);
  expect(refresh).not.toHaveBeenCalled();
  setVisibility('visible');
  expect(refresh).toHaveBeenCalledTimes(1);
});

test('stops when the page goes away', () => {
  const { unmount } = render(<AutoRefresh />);
  unmount();
  vi.advanceTimersByTime(REFRESH_MS * 3);
  setVisibility('visible');
  expect(refresh).not.toHaveBeenCalled();
});
