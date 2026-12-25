import { config } from '../config';

type Qa = { q: string; a: string };

const faqs: Qa[] = [
  {
    q: 'Is a job guaranteed at the end?',
    a:
      'No. Placement support here means helping you get shortlisted, as part of the batch: an ATS-ready resume, your LinkedIn, GitHub and portfolio, preparation for specific companies, mock interviews and career guidance. Getting the job comes down to you in the interview.',
  },
  {
    q: 'How much time will it take?',
    a: `${config.hours} hours of structured learning, about ${config.hoursPerDay} hours a day for about ${config.months} months. You are expected to attend regularly, do your assignments and take part in class.`,
  },
  {
    q: 'Do I need my own laptop?',
    a: 'Yes. A laptop is compulsory.',
  },
  {
    q: 'What will I have to show at the end?',
    a:
      'Three deployed projects, each with a live URL, a GitHub repo, an architecture diagram and a demo video, and each defended in a viva. More than 300 DSA questions worked through. And a resume, LinkedIn, GitHub and portfolio ready to send.',
  },
  {
    q: 'Who gets the AI internship opportunity?',
    a:
      'Top performers are eligible for an AI application internship opportunity. It depends on your attendance, the quality of your projects and your viva, so it is not offered to everyone.',
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-paper">
      <div className="wrap section grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4" data-reveal>
          <span className="eyebrow" style={{ ['--dot' as string]: 'var(--color-sky)' }}>FAQ</span>
          <h2 id="faq-title" className="h-lg mt-5" data-split>
            Straight <span className="mark">answers</span>
          </h2>
        </div>
        <div className="faq lg:col-span-8" data-stagger>
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p className="max-w-[40rem] px-6 pb-6 text-[1.05rem] font-medium leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
