/** Small botanical mark used as decoration. */
export function LeafMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden="true">
      <path d="M32 58c-1.2-9.7 1-18.9 6.4-26.6C44.4 22.8 52.7 17 62 14c-2 10.6-6.8 19.3-14.2 25.4C41.8 44.4 36.5 50 32 58Z" />
      <path d="M30 58C24.8 50.4 18.7 45.3 11.6 42.1 6.4 39.8 3 35 2 28.5c8.4 1.1 15.4 4.6 20.4 10.4 4 4.6 6.6 11 7.6 19.1Z" opacity=".75" />
      <path d="M31 57.5c.6-11.2-1.6-22.4-6.7-33.4C21.6 18.4 22.3 11.6 26.3 6c6.2 7.5 8.6 16.4 7.3 26.6-.9 7.4-1.8 15.7-2.6 24.9Z" opacity=".5" />
    </svg>
  );
}
