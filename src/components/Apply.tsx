import { config, rupees, telHref, mailHref, whatsappHref, mapHref } from '../config';

export function Apply() {
  const facts = [
    { term: 'Early-bird fee', value: rupees(config.earlyFee) },
    { term: 'Early-bird fee until', value: config.earlyFeeEnds },
    { term: 'Regular fee', value: rupees(config.fee) },
    { term: 'Seats', value: `${config.seatsMin} to ${config.seatsMax}` },
    { term: 'Length', value: `${config.hours} hours, about ${config.months} months` },
    { term: 'Batch starts', value: config.startDate },
  ].filter((f) => f.value);

  return (
    <section id="apply" aria-labelledby="apply-title" className="bg-paper-deep">
      <div className="wrap section grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="min-w-0 lg:col-span-7" data-reveal>
          <span className="eyebrow">Apply</span>
          <h2 id="apply-title" className="h-xl mt-5" data-split>
            Grab your <span className="mark" style={{ ['--mark' as string]: 'var(--color-green)' }}>seat</span>
          </h2>
          <p className="lede mt-5 max-w-xl">
            Call us, or send an email with your name, your phone number, and your college and
            year.
          </p>

          {config.phone && (
            <p className="mt-8">
              <a href={telHref} className="apply-phone" aria-label={`Call ${config.phone}`}>
                {config.phone}
              </a>
            </p>
          )}

          {(config.email || whatsappHref) && (
            <div className="mt-10 flex flex-wrap gap-3">
              {config.email && (
                <a href={mailHref} className="btn btn-lg">
                  Email your application
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  className="btn btn-lg btn-quiet"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Message on WhatsApp
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          )}
          {config.email && (
            <p className="mt-5 max-w-xl text-ink-soft">
              The email opens with the message already started, addressed to{' '}
              <span className="break-all text-ink">{config.email}</span>.
            </p>
          )}
        </div>

        <div className="min-w-0 space-y-8 lg:col-span-5 lg:pt-3" data-stagger>
          <div className="card px-6 py-2">
            <h3 className="sr-only">The batch at a glance</h3>
            <dl>
              {facts.map((f) => (
                <div
                  key={f.term}
                  className="flex items-baseline justify-between gap-6 border-b-2 border-ink/10 py-3.5 last:border-0"
                >
                  <dt className="text-ink-soft">{f.term}</dt>
                  <dd className="text-right font-display text-[1.1rem] font-bold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {config.address && (
            <div className="card overflow-hidden" style={{ ['--bg' as string]: 'var(--color-chalk)' }}>
              <img
                src="./building.webp"
                alt={`The ${config.academy} building in ${config.city}`}
                width={1084}
                height={1451}
                loading="lazy"
                className="aspect-[4/3] w-full border-b-2 border-ink object-cover object-top"
              />
              <div className="p-6">
              <h3 className="text-[1.6rem]">Find us</h3>
              <address className="mt-3 text-lg not-italic leading-relaxed">
                {config.academy}
                <br />
                {config.address}
              </address>
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-quiet mt-5"
              >
                Open in Google Maps
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
