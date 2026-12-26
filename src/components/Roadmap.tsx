import { months } from '../curriculum';

const TONE = ['var(--color-yellow)', 'var(--color-sky)', 'var(--color-green)', 'var(--color-lilac)', 'var(--color-chalk)', 'var(--color-yellow)', 'var(--color-red)'];

const projects = [
  'A campus and career management platform',
  'A smart support desk with RAG',
  'An industry capstone, built as a SaaS product',
];

const roles = ['Full Stack Developer (Java and React)', 'AI Full Stack Engineer', 'Backend Engineer'];

export function Roadmap() {
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="tone-dark bg-ink text-chalk">
      <div data-rail-pin className="overflow-hidden">
        <div className="wrap section lg:flex lg:h-[calc(100svh-3.5rem)] lg:flex-col lg:justify-center lg:py-6">
          <div className="max-w-2xl" data-reveal>
            <span className="eyebrow" style={{ ['--dot' as string]: 'var(--color-yellow)' }}>
              7 months
            </span>
            <h2 id="roadmap-title" className="h-lg mt-5" data-split>
              Month by <span className="text-yellow">month</span>
            </h2>
            <p className="lede mt-5">Each month has one focus, and you end it with something you have made.</p>
          </div>
          <ol className="months mt-12 sm:grid-cols-2 lg:mt-8" data-rail>
            {months.map((m, i) => (
              <li key={m.focus} className="card month" style={{ ['--bg' as string]: TONE[i], ['--shadow' as string]: 'var(--color-chalk)' }}>
                <p className="month-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <p className="mt-6 text-[0.85rem] font-bold uppercase tracking-wider">Month {i + 1}</p>
                <h3 className="mt-1 text-[1.6rem]">{m.focus}</h3>
                <p className="mt-auto pt-6 font-medium leading-snug">
                  <span className="sr-only">What you make: </span>
                  {m.make}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="wrap grid gap-6 pb-20 md:pb-28 lg:grid-cols-2" data-stagger>
        <div className="card p-7" style={{ ['--bg' as string]: 'var(--color-chalk)' }}>
          <h3 className="text-[1.9rem]">Three projects, each defended in a viva</h3>
          <ol className="mt-6 space-y-3">
            {projects.map((p, i) => (
              <li key={p} className="flex items-baseline gap-4 border-t-2 border-ink pt-3 text-[1.15rem] font-semibold">
                <span className="font-display text-[1.6rem] font-extrabold text-red">{i + 1}</span>
                {p}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-ink-soft">Each one goes live with a URL, a GitHub repo, an architecture diagram and a demo video.</p>
        </div>
        <div className="card p-7" style={{ ['--bg' as string]: 'var(--color-lilac)' }}>
          <h3 className="text-[1.9rem]">Pick your role track</h3>
          <ul className="mt-6 flex flex-col items-start gap-3">
            {roles.map((r) => (
              <li key={r} className="chip text-[1.05rem]">
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-ink/80">In months 6 and 7 you choose one, and the final work is shaped around it.</p>
        </div>
      </div>
    </section>
  );
}
