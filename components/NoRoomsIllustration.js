// Friendly drawing for "no rooms available": a calendar with a sleeping moon.
// Decorative only (aria-hidden); the heading next to it carries the meaning.
export default function NoRoomsIllustration({ className = "h-32 w-40" }) {
  return (
    <svg viewBox="0 0 160 128" aria-hidden="true" className={className}>
      <circle cx="80" cy="68" r="56" className="fill-primary-soft" />
      <rect x="38" y="38" width="84" height="70" rx="10" className="fill-white stroke-primary" strokeWidth="3" />
      <path d="M38 58h84" className="stroke-primary" strokeWidth="3" />
      <path d="M58 30v16M102 30v16" className="stroke-primary" strokeWidth="4" strokeLinecap="round" />
      {/* crescent moon */}
      <path d="M88 70a14 14 0 1 0 6 26a11 11 0 1 1-6-26Z" className="fill-accent" />
      {/* zzz */}
      <path
        d="M54 72h8l-8 9h8M64 84h6l-6 7h6"
        className="stroke-primary/60"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="132" cy="28" r="4" className="fill-accent/70" />
      <circle cx="24" cy="46" r="3" className="fill-primary/40" />
    </svg>
  );
}
