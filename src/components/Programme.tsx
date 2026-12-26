import { config } from '../config';
import { tracks } from '../curriculum';

const TONE = ['var(--color-sky)', 'var(--color-yellow)', 'var(--color-lilac)', 'var(--color-green)', 'var(--color-red)', 'var(--color-chalk)'];
// Backend and frontend take half the row each; the four short tracks share the next row
const SPAN = ['sm:col-span-2 lg:col-span-6', 'sm:col-span-2 lg:col-span-6', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-3'];

const stats = [
  { n: config.hours, l: 'hours of guided learning', bg: 'var(--color-yellow)' },
  { n: config.months, l: 'months, about 2 hours a day', bg: 'var(--color-chalk)' },
  { n: config.seatsMax, l: `seats at most, ${config.seatsMin} at least`, bg: 'var(--color-lilac)' },
  { n: 3, l: 'live projects, each defended in a viva', bg: 'var(--color-green)' },
];

export function Programme() {
  return (
    <section id="programme" aria-labelledby="programme-title" className="bg-paper">
      <div className="wrap section">
        <div className="max-w-3xl" data-reveal>
          <span className="eyebrow">The programme</span>
          <h2 id="programme-title" className="h-lg mt-5" data-split>
            What the <span className="mark">{config.hours} hours</span> hold?
          </h2>
          <p className="lede mt-5">
            {config.hoursPerDay} hours a day, for about {config.months} months. Backend, frontend, DSA, system design, DevOps
            and databases, taught in a fixed order and practised hands-on in practical classes.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4" data-stagger>
          {stats.map((s) => (
            <li key={s.l} className="card stat" style={{ ['--bg' as string]: s.bg }}>
              <p className="stat-n" data-count={s.n}>
                {s.n}
              </p>
              <p className="stat-l">{s.l}</p>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-12" data-stagger>
          {tracks.map((t, i) => (
            <article key={t.name} className={`card flex flex-col p-6 sm:p-7 ${SPAN[i] ?? ''}`} style={{ ['--bg' as string]: TONE[i % TONE.length] }}>
              <div className="flex items-start justify-between gap-4">
                <h3 className={i < 2 ? 'text-[2rem] sm:text-[2.4rem]' : 'text-[1.7rem] sm:text-[1.9rem]'}>{t.name}</h3>
                {i < 2 && (
                  <p className="sticker h-[4.6rem] w-[4.6rem] shrink-0 rotate-6 text-[1.35rem]" style={{ ['--bg' as string]: 'var(--color-chalk)' }}>
                    <span>
                      {t.subjects.length}
                      <span className="block text-[0.7rem] font-bold tracking-wide">TOPICS</span>
                    </span>
                  </p>
                )}
              </div>
              <ul className="mt-6 flex flex-wrap gap-2.5">
                {t.subjects.map((s) => (
                  <li key={s.name} className="chip">
                    {s.name}
                  </li>
                ))}
              </ul>
              {t.note && <p className="mt-auto pt-6 font-semibold leading-snug">{t.note}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
