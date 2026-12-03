/** Brand mark: a stylised mango with a leaf. */
export function MangoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="mm-g" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#FFE082" />
          <stop offset=".6" stopColor="#FFB300" />
          <stop offset="1" stopColor="#E65100" />
        </radialGradient>
      </defs>
      <ellipse cx="30" cy="36" rx="15" ry="20" transform="rotate(-25 30 36)" fill="url(#mm-g)" />
      <ellipse cx="42" cy="14" rx="4" ry="10" transform="rotate(50 42 14)" fill="#2E7D32" />
      <path d="M38 18 q2 -4 1 -8" stroke="#4a3222" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
