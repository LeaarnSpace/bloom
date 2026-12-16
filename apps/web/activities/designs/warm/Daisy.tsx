/** The flower in the hero card (Figma 1014:24851). Decorative. */
export const Daisy = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 108 150" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
    <path d="M53 96c-2 18 3 34 1 53" />
    {Array.from({ length: 8 }, (_, i) => (
      <ellipse key={i} cx="54" cy="21" rx="11" ry="20" fill="#fffcee" transform={`rotate(${i * 45 + 8} 54 50)`} />
    ))}
    <circle cx="54" cy="50" r="13" fill="#e3edff" />
  </svg>
);
