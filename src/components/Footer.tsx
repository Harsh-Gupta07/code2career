import { config } from '../config';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="tone-dark border-t-2 border-ink bg-ink text-chalk">
      <div className="wrap flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between">
        <div>
          <img src="./logo-white.webp" alt={`${config.brand}, ${config.academy}`} width={2000} height={648} className="h-10 w-auto" loading="lazy" />
          <p className="mt-6 font-display text-[3rem] font-extrabold leading-none tracking-tight sm:text-[4.5rem]">{config.batch}<span className="text-red">.</span></p>
          <p className="mt-3 max-w-md text-chalk-soft">
            A Full Stack and AI career programme by {config.academy} ({config.brand}),{' '}
            {config.city}.
          </p>
        </div>
        <div className="text-chalk-soft md:text-right">
          {config.site && (
            <p>
              <a href={config.site} className="text-lg font-bold text-yellow underline">
                {config.siteLabel || config.site}
              </a>
            </p>
          )}
          <p className="mt-2 text-[0.9375rem]">
            © {year} {config.academy}
          </p>
        </div>
      </div>
    </footer>
  );
}
