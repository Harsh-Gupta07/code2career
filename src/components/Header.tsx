import { config, rupees } from '../config';
import { ApplyButton } from './ApplyButton';

export function Header() {
  return (
    <header className="site-header">
      <div className="wrap flex h-14 items-center gap-3 sm:gap-4">
        <a href="#programme" className="skip-story">
          Skip the story
        </a>
        <a href="#" className="order-first mr-auto flex min-w-0 items-center gap-2.5 no-underline sm:gap-3" aria-label={`${config.batch} by ${config.academy}`}>
          <img src="./logo.webp" alt="" width={2000} height={648} className="h-7 w-auto shrink-0 sm:h-8" />
          <span className="hidden h-6 w-0.5 bg-ink xs:block" aria-hidden="true" />
          <span className="hidden whitespace-nowrap font-display text-[1.05rem] font-extrabold tracking-tight text-ink xs:inline sm:text-[1.25rem]">
            {config.batch}
          </span>
        </a>
        <a href="#fee" className="hidden whitespace-nowrap rounded-full border-2 border-ink bg-yellow px-3.5 py-1.5 text-[0.9rem] font-semibold no-underline sm:inline">
          Early fee <strong className="text-ink">{rupees(config.earlyFee)}</strong>
          <s className="ml-2 text-ink/60">
            <span className="sr-only">regular fee </span>
            {rupees(config.fee)}
          </s>
        </a>
        <ApplyButton size="sm">Apply</ApplyButton>
      </div>
    </header>
  );
}
