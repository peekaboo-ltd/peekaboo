import { useCallback, useEffect, useRef, type RefObject } from 'react';
import Lenis from 'lenis';

/** Space kept above a section scrolled into view, so the sticky nav doesn't cover it. */
const NAV_OFFSET = -72;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Eased wheel scrolling for the landing page only. Touch keeps the device's
 * own scrolling, and nothing changes when the visitor asks for reduced
 * motion. Returns a scrollTo that goes through the same easing, so buttons
 * that jump down the page feel the same as the wheel.
 */
export const useSmoothScroll = () => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      anchors: { offset: NAV_OFFSET },
    });
    lenisRef.current = lenis;

    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return useCallback((target: HTMLElement | null) => {
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: NAV_OFFSET });
    } else {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }, []);
};

/**
 * Reveals sections as they scroll into view, once each. Elements marked
 * `data-reveal` fade up; the direct `li` children of `data-reveal-stagger`
 * follow one after another. The hidden starting state only applies once
 * this hook has marked the page ready, so without JavaScript, or with
 * reduced motion, everything is simply visible.
 */
export const useScrollReveal = (rootRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-stagger]'));
    root.querySelectorAll<HTMLElement>('[data-reveal-stagger]').forEach((list) => {
      Array.from(list.children).forEach((child, index) => {
        (child as HTMLElement).style.setProperty('--reveal-i', String(Math.min(index, 6)));
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute('data-revealed', '');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.1 },
    );

    targets.forEach((target) => observer.observe(target));
    root.classList.add('reveal-ready');

    return () => {
      observer.disconnect();
      root.classList.remove('reveal-ready');
    };
  }, [rootRef]);
};
