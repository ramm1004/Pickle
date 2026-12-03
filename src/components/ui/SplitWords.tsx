/**
 * Renders text as masked words so GSAP can animate each word rising into view
 * (`[data-word]`). Rendered on the server, so the heading stays fully indexable.
 */
export function SplitWords({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <span data-word className="inline-block will-change-transform">
            {w}&nbsp;
          </span>
        </span>
      ))}
    </span>
  );
}
