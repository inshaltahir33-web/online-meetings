/** Orange gradient camera tile, drawn for this app. */
export function AppIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id="app-icon-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6a33c" />
          <stop offset="1" stopColor="#e2683a" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="11" fill="url(#app-icon-grad)" />
      <rect x="9" y="15" width="19" height="18" rx="4" fill="#fff" />
      <path d="M31 21.5l8-4.5v14l-8-4.5z" fill="#fff" />
      <circle cx="16" cy="21" r="2" fill="#e8873a" />
      <path d="M12.5 29c.6-2.2 2.2-3 3.5-3s2.900.8 3.500 3z" fill="#e8873a" />
    </svg>
  );
}
