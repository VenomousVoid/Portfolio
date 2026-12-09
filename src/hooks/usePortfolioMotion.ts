import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function usePortfolioMotion(
  rootRef: RefObject<HTMLElement | null>,
  onSettled: () => void
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      onSettled();
      return;
    }

    const ctx = gsap.context(() => {
      const heroItems = gsap.utils.toArray<HTMLElement>('.js-hero-reveal', root);
      if (heroItems.length > 0) {
        gsap.fromTo(
          heroItems,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            onComplete: onSettled,
          }
        );
      }

      const cards = gsap.utils.toArray<HTMLElement>('.js-reveal-card', root);
      const deferredCards: HTMLElement[] = [];

      cards.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          gsap.fromTo(
            el,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.48,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              onComplete: onSettled,
            }
          );
        } else {
          deferredCards.push(el);
        }
      });

      if (deferredCards.length > 0) {
        gsap.set(deferredCards, { y: 18, opacity: 0 });
        ScrollTrigger.batch(deferredCards, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.07,
              ease: 'power3.out',
              overwrite: true,
              clearProps: 'transform,opacity',
              onComplete: onSettled,
            });
          },
        });
      }

      const timelineSteps = gsap.utils.toArray<HTMLElement>('.js-timeline-step', root);
      if (timelineSteps.length > 0) {
        gsap.set(timelineSteps, { y: 16, opacity: 0 });
        ScrollTrigger.batch(timelineSteps, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.48,
              stagger: 0.09,
              ease: 'power3.out',
              overwrite: true,
              clearProps: 'transform,opacity',
              onComplete: onSettled,
            });
          },
        });
      }

      ScrollTrigger.addEventListener('refresh', onSettled);
    }, root);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        ctx.revert();
        onSettled();
      }
    };
    motionQuery.addEventListener('change', handleMotionChange);

    onSettled();

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      ScrollTrigger.removeEventListener('refresh', onSettled);
      ctx.revert();
    };
  }, [rootRef, onSettled]);
}
