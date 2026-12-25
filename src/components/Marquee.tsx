const WORDS = ['Core Java', 'DSA', 'Spring Boot', 'React', 'Spring AI', 'SQL', 'Spring Security', 'DevOps', 'System design', 'Tailwind', 'GSAP', 'RAG'];

/** A strip of the stack that slides with the scroll. Decorative: the same subjects are listed below. */
export function Marquee({ reverse = false }: { reverse?: boolean }) {
  const row = [...WORDS, ...WORDS];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track" data-marquee={reverse ? '1' : '-1'}>
        {row.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
    </div>
  );
}
