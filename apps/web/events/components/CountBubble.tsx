// How many events a filter option would show, as a small bubble. Screen
// readers hear "Lagos, 12 events" rather than a bare number.
export function CountBubble({
  count,
  className,
  hiddenClassName,
}: {
  count: number;
  className?: string;
  /** The design's screen-reader-only class. */
  hiddenClassName: string | undefined;
}) {
  return (
    <span className={className} data-zero={count === 0 || undefined}>
      <span aria-hidden>{count}</span>
      <span className={hiddenClassName}>, {count === 1 ? "1 event" : `${count} events`}</span>
    </span>
  );
}
