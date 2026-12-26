import { config, rupees } from '../config';
import { ApplyButton } from './ApplyButton';
import { SeatPlan } from './SeatPlan';

export function Offer() {
  const saved = config.fee - config.earlyFee;
  return (
    <section id="fee" aria-labelledby="fee-title" className="relative overflow-hidden bg-yellow">
      <div className="wrap section grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-center lg:gap-16">
        <div data-reveal>
          <span className="eyebrow">{config.earlyFeeEnds ? `Early bird · till ${config.earlyFeeEnds.replace(/ \d{4}$/, '')}` : 'Early-bird fee'}</span>
          <h2 id="fee-title" className="h-lg mt-5" data-split>
            Skip the {rupees(config.fee)}.{' '}
            <span className="mark" style={{ ['--mark' as string]: 'var(--color-chalk)' }}>
              Lock in early.
            </span>
          </h2>
          <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3">
            <p className="offer-price" data-price>
              <span className="sr-only">Early-bird fee: </span>
              <span className="offer-rupee">₹</span>
              {config.earlyFee.toLocaleString('en-IN')}
            </p>
            <p className="offer-was pb-3">
              <s>
                <span className="sr-only">Regular fee: </span>
                {rupees(config.fee)}
              </s>
            </p>
          </div>
          {saved > 0 && (
            <p className="mt-6 inline-block -rotate-1 rounded-full border-2 border-ink bg-chalk px-5 py-2 text-[1.1rem] font-bold shadow-[4px_4px_0_var(--color-ink)]">
              You save {rupees(saved)}
            </p>
          )}
          {config.earlyFeeEnds && (
            <p className="mt-5 text-xl font-bold leading-snug">
              Early bird closes on {config.earlyFeeEnds}. After that, it is {rupees(config.fee)}.
            </p>
          )}
          <p className="mt-6 max-w-xl text-lg font-medium leading-relaxed">
            The batch is {config.seatsMin} to {config.seatsMax} students. It is selective and mentor-led, and the
            assignment for every topic gets checked.
          </p>
          <div className="mt-9">
            <ApplyButton>Apply at {rupees(config.earlyFee)}</ApplyButton>
          </div>
        </div>
        <div className="card tone-dark p-6 text-chalk" style={{ ['--bg' as string]: 'var(--color-ink)' }} data-reveal>
          <SeatPlan />
        </div>
      </div>
    </section>
  );
}
