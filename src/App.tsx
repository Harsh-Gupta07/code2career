import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Header } from './components/Header';
import { Story } from './components/Story';
import { Programme } from './components/Programme';
import { Roadmap } from './components/Roadmap';
import { Support } from './components/Support';
import { Offer } from './components/Offer';
import { Faq } from './components/Faq';
import { Apply } from './components/Apply';
import { Footer } from './components/Footer';
import { Marquee } from './components/Marquee';
import { useScrollFx } from './scrollFx';

export function App() {
  useScrollFx();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ anchors: { offset: -64 }, lerp: 0.12 });
    const tick = (t: number) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return (
    <>
      <Header />
      <main>
        <Story />
        <Marquee />
        <Programme />
        <Roadmap />
        <Support />
        <Marquee reverse />
        <Offer />
        <Faq />
        <Apply />
      </main>
      <Footer />
    </>
  );
}
