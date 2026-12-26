import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Wrap each word of a heading in a span, keeping marked phrases whole. Runs once per element. */
function splitWords(el: HTMLElement) {
  if (el.dataset.splitDone) return [...el.querySelectorAll<HTMLElement>('.w')];
  el.dataset.splitDone = '1';
  const out: HTMLElement[] = [];
  const wrap = (node: Node) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.style.display = 'inline-block';
    s.appendChild(node);
    out.push(s);
    return s;
  };
  for (const node of [...el.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      for (const part of (node.textContent ?? '').split(/(\s+)/)) {
        if (!part) continue;
        frag.appendChild(/\s/.test(part) ? document.createTextNode(part) : wrap(document.createTextNode(part)));
      }
      el.replaceChild(frag, node);
    } else {
      const holder = document.createElement('span');
      el.replaceChild(holder, node);
      holder.replaceWith(wrap(node));
    }
  }
  return out;
}

/** Scroll-driven motion for the page below the film. Everything is visible without it. */
export function useScrollFx() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const once = (trigger: Element, start = 'top 85%') => ({ trigger, start, once: true });

      gsap.utils.toArray<HTMLElement>('[data-split]').forEach((h) => {
        gsap.from(splitWords(h), { yPercent: 70, opacity: 0, rotate: 3, duration: 0.8, ease: 'power3.out', stagger: 0.07, scrollTrigger: once(h, 'top 88%') });
      });
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        const kids = [...el.children].filter((k) => !k.hasAttribute('data-split'));
        gsap.from(kids, { y: 36, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger: once(el) });
      });
      gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((el) => {
        gsap.from(el.children, {
          y: 70, opacity: 0, rotate: (i: number) => (i % 2 ? 2.5 : -2.5), duration: 0.9, ease: 'back.out(1.4)', stagger: 0.11,
          scrollTrigger: once(el, 'top 82%'),
        });
      });
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count);
        const v = { n: 0 };
        gsap.to(v, { n: end, duration: 1.6, ease: 'power2.out', scrollTrigger: once(el, 'top 90%'), onUpdate: () => (el.textContent = String(Math.round(v.n))) });
      });
      gsap.utils.toArray<HTMLElement>('[data-marquee]').forEach((el) => {
        const dir = Number(el.dataset.marquee);
        gsap.fromTo(el, { xPercent: dir < 0 ? 0 : -25 }, { xPercent: dir < 0 ? -25 : 0, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      });
      gsap.utils.toArray<HTMLElement>('[data-price]').forEach((el) => {
        gsap.from(el, { scale: 0.6, rotate: -6, opacity: 0, duration: 1, ease: 'elastic.out(1, 0.6)', scrollTrigger: once(el) });
      });
    });

    // A sideways rail for the months on wide screens: the section holds while the cards slide past
    mm.add('(min-width: 64rem) and (prefers-reduced-motion: no-preference)', () => {
      const rail = document.querySelector<HTMLElement>('[data-rail]');
      const pin = document.querySelector<HTMLElement>('[data-rail-pin]');
      if (!rail || !pin) return;
      rail.classList.add('is-rail');
      const distance = () => Math.max(0, rail.scrollWidth - pin.clientWidth + rail.getBoundingClientRect().left);
      gsap.to(rail, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          // Hold it just under the fixed header, so nothing hides behind it
          start: () => `top ${document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0}px`,
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      return () => rail.classList.remove('is-rail');
    });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);
    return () => {
      window.removeEventListener('load', refresh);
      mm.revert();
    };
  }, []);
}
