import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BEATS, HERO_END } from '../story/timeline';
import { config, rupees } from '../config';
import { ApplyButton } from './ApplyButton';
import type { StoryDrive } from '../scene/StoryCanvas';

gsap.registerPlugin(ScrollTrigger);
// The board, monitor and list are painted on canvas, so their fonts must be in before the first frame
const fonts = () =>
  Promise.race([
    new Promise((done) => setTimeout(done, 3000)), // never hold the film hostage to a slow font
    Promise.all(['58px Kalam', '800 40px "Bricolage Grotesque Variable"', '500 24px "Plus Jakarta Sans Variable"', '700 50px "Plus Jakarta Sans Variable"'].map((f) => document.fonts.load(f))).catch(() => []),
  ]);
const StoryCanvas = lazy(async () => {
  const module = await import('../scene/StoryCanvas');
  await Promise.all([module.castReady, fonts()]);
  return module;
});

class Guard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const canRender3D = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

const TAGS: Record<string, [string, string]> = {
  enter: ['Day one', '#ffd60a'],
  class: ['Classroom', '#4da3ff'],
  lab: ['Practical classes', '#3dbe5a'],
  list: ['Shortlist', '#b9a6ff'],
  placed: ['Interview', '#e8202f'],
};

function HeroCopy() {
  return (
    <>
      <p className="hero-badge"><i aria-hidden="true" />{config.startDate ? `Starts ${config.startDate} · ${config.seatsMax} seats only` : `Only ${config.seatsMax} seats in the batch`}</p>
      <h1>From your first line of code to your <em>first interview</em></h1>
      <p className="hero-lead">
        {config.batch} is the premium full stack and AI batch at {config.academy}, {config.city}. {config.hours} hours, about {config.months} months,{' '}
        {config.seatsMin} to {config.seatsMax} students.
      </p>
      <div className="hero-act">
        <ApplyButton size="lg">Apply for a seat</ApplyButton>
        <p>
          <strong>{rupees(config.earlyFee)}</strong> early fee <s>{rupees(config.fee)}</s>
        </p>
      </div>
    </>
  );
}

/** Reduced motion, or no WebGL: the same story as a sequence of stills. */
function StillStory() {
  return (
    <section className="stills" aria-label="How the batch works">
      <div className="still-hero">
        <div className="hero-copy">
          <HeroCopy />
        </div>
        <img src="./stills/hero.jpg" alt="The academy building with a student arriving at the gate" width={1440} height={900} />
      </div>
      {BEATS.map((b) => (
        <figure key={b.id}>
          <img src={`./stills/${b.id}.jpg`} alt="" width={1440} height={900} loading="lazy" />
          <figcaption>
            <h2>{b.title}</h2>
            <p>{b.text}</p>
          </figcaption>
        </figure>
      ))}
    </section>
  );
}

export function Story() {
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !canRender3D());
  const [beat, setBeat] = useState<string>('hero');
  const [ready, setReady] = useState(false);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const drive = useRef<StoryDrive>({ p: 0, kick: () => {} });

  useEffect(() => {
    if (still || !section.current) return;
    // Phones: the first swipe should carry you to the open doors, so the start of the film runs quicker
    const phone = window.matchMedia('(max-width: 820px)');
    const go = (progress: number) => {
      const [swipe, doors] = [0.06, 0.12];
      const p = !phone.matches ? progress : progress < swipe ? (progress / swipe) * doors : doors + ((progress - swipe) / (1 - swipe)) * (1 - doors);
      drive.current.p = p;
      drive.current.kick();
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      setBeat(p < HERO_END ? 'hero' : (BEATS.find((b) => p >= b.from && p < b.to)?.id ?? ''));
    };
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: () => `top ${innerHeight - stage.current!.offsetHeight}px`,
      end: 'bottom bottom',
      onUpdate: (s) => go(s.progress),
      onRefresh: (s) => go(s.progress),
    });
    if (import.meta.env.DEV) (window as unknown as { __story: unknown }).__story = { set: go, drive };
    return () => st.kill();
  }, [still]);

  if (still) return <StillStory />;
  return (
    <section ref={section} className="story" aria-label="The Code2Career journey">
      <div ref={stage} className="stage">
        <picture>
          <source media="(max-width: 820px)" srcSet="./stills/hero-phone.jpg" />
          <img className={ready ? 'poster gone' : 'poster'} src="./stills/hero.jpg" alt="" />
        </picture>
        <Guard onFail={() => setStill(true)}>
          <Suspense fallback={null}>
            <StoryCanvas drive={drive} still={false} onReady={() => setReady(true)} />
          </Suspense>
        </Guard>
        <div className={`hero-copy over ${beat === 'hero' ? 'on' : ''}`} {...(beat === 'hero' ? {} : { inert: '' })}>
          <HeroCopy />
        </div>
        {BEATS.map((b) => (
          <div
            key={b.id}
            aria-hidden="true"
            data-tag={TAGS[b.id]?.[0]}
            style={{ ['--tag' as string]: TAGS[b.id]?.[1] }}
            className={`caption ${b.side} ${beat === b.id ? 'on' : ''}`}
          >
            <h2>{b.title}</h2>
            <p>{b.text}</p>
          </div>
        ))}
        <ol className="sr-only">
          {BEATS.map((b) => (
            <li key={b.id}>
              <h2>{b.title}</h2>
              <p>{b.text}</p>
            </li>
          ))}
        </ol>
        <div className="track" aria-hidden="true">
          <div ref={bar} />
        </div>
      </div>
    </section>
  );
}
