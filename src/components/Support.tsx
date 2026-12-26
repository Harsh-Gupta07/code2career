import { config } from '../config';

const parts = [
  {
    where: 'In the classroom',
    title: 'Every topic ends in an assignment. Every assignment gets checked.',
    body: [
      'A test every week, so you always know where you stand. You ask questions, present your work to the batch and take part in competitions within it.',
      'You work through more than 300 DSA questions, with doubt-clearing support when something will not click.',
    ],
    bg: 'var(--color-sky)',
  },
  {
    where: 'In practical classes',
    title: 'You do not just learn a topic. You build with it.',
    body: [
      'Hackathons during the batch, and three projects taken all the way to a live URL.',
      'Then a viva: you explain what you built and why, and answer questions about it.',
    ],
    bg: 'var(--color-green)',
  },
  {
    where: 'At the notice board',
    title: 'Then the work turns to getting you shortlisted.',
    body: [
      'An ATS-ready resume, your LinkedIn, GitHub and portfolio in order, company-specific preparation, mock interviews and career guidance.',
      'Top performers are eligible for an AI application internship opportunity, based on attendance, projects and the viva.',
    ],
    bg: 'var(--color-yellow)',
  },
];

export function Support() {
  return (
    <section id="how" aria-labelledby="how-title" className="bg-paper-deep">
      <div className="wrap section">
        <div className="max-w-3xl" data-reveal>
          <span className="eyebrow" style={{ ['--dot' as string]: 'var(--color-green)' }}>
            How it works
          </span>
          <h2 id="how-title" className="h-lg mt-5" data-split>
            You just <span className="mark" style={{ ['--mark' as string]: 'var(--color-sky)' }}>walked through it</span>
          </h2>
          <p className="lede mt-5">A classroom, practical classes, a notice board. Here is what each one asks of you, and what you get back.</p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3" data-stagger>
          {parts.map((p, i) => (
            <article key={p.where} className="card flex flex-col p-7" style={{ ['--bg' as string]: p.bg }}>
              <p className="flex items-center justify-between text-[0.85rem] font-bold uppercase tracking-wider">
                {p.where}
                <span className="font-display text-[2.6rem] leading-none tracking-tight" aria-hidden="true">
                  0{i + 1}
                </span>
              </p>
              <h3 className="mt-6 text-[1.6rem]">{p.title}</h3>
              <div className="mt-5 space-y-3 font-medium leading-relaxed">
                {p.body.map((b) => (
                  <p key={b}>{b}</p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="card relative mt-14 overflow-hidden p-8 sm:p-12" style={{ ['--bg' as string]: 'var(--color-ink)' }} data-reveal>
          <div className="tone-dark text-chalk">
            <p className="text-[0.85rem] font-bold uppercase tracking-wider text-yellow">What we expect from you</p>
            <p className="h-lg mt-4 max-w-3xl font-display font-extrabold tracking-tight">
              {config.hours} hours only count if you <span className="text-yellow">show up</span> for them.
            </p>
            <p className="lede mt-5 max-w-2xl">Come regularly, do your assignments and take part in class. And bring your own laptop: it is compulsory.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
