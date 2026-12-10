// The VPN logo (same drawing as app/icon.svg): a dark tile with a shield,
// an arc and a blue core. Inline, so it needs no extra request. Decorative:
// the "VPN" word next to it names the app. Its colors are the brand's own;
// only the tile edge changes in dark mode (--mark-edge in app/globals.css).
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className="brand-mark"
    >
      <rect x="0" y="0" width="64" height="64" rx="15" fill="#141312" />
      <rect x="0.5" y="0.5" width="63" height="63" rx="14.5" fill="none" stroke="var(--mark-edge)" strokeWidth="1" />
      <g fill="none" stroke="#fbfbfa" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 12 L48 18 V31 C48 41.5 41 48.5 32 52 C23 48.5 16 41.5 16 31 V18 Z" strokeWidth="4" />
        <path d="M24.5 34.5 A9 9 0 0 1 39.5 34.5" strokeWidth="3.2" />
      </g>
      <circle cx="32" cy="37" r="3.6" fill="#6fa0d4" />
    </svg>
  );
}
