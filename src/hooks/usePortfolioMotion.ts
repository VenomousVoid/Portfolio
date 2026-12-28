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

    const pipelineTweens: gsap.core.Tween[] = [];
    const ctx = gsap.context(() => {
      const heroItems = gsap.utils.toArray<HTMLElement>('.js-hero-reveal', root);
      const heroKicker = gsap.utils.toArray<HTMLElement>('.js-hero-kicker', root);
      const heroInk = gsap.utils.toArray<HTMLElement>('.js-hero-ink-reveal', root);
      if (heroItems.length > 0 || heroKicker.length > 0 || heroInk.length > 0) {
        const heroTimeline = gsap.timeline({ onComplete: onSettled });
        if (heroInk.length > 0) {
          heroTimeline.fromTo(
            heroInk,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: 1.15,
              ease: 'power2.inOut',
              clearProps: 'clipPath',
            },
            0
          );
        }
        if (heroKicker.length > 0) {
          heroTimeline.fromTo(
            heroKicker,
            { y: 8, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.28,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0
          );
        }
        if (heroItems.length > 0) {
          heroTimeline.fromTo(
            heroItems,
            { y: 10, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.3,
              stagger: 0.05,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.68
          );
        }
      }

      const cards = gsap
        .utils
        .toArray<HTMLElement>('.js-reveal-card', root);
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

      const projectPipelines = gsap.utils.toArray<HTMLElement>('.project-pipeline', root);
      projectPipelines.forEach((pipeline) => {
        ScrollTrigger.create({
          trigger: pipeline,
          start: 'top 88%',
          once: true,
          onEnter: () => {
            const traces = gsap
              .utils
              .toArray<SVGPathElement>('.js-pipeline-trace', pipeline)
              .filter((path) => {
                const group = path.closest<SVGGElement>(
                  '.project-pipeline-connectors-wide, .project-pipeline-connectors-narrow'
                );
                return group !== null && getComputedStyle(group).display !== 'none';
              });

            traces.forEach((path, index) => {
              const length = path.getTotalLength();
              const tween = gsap.fromTo(
                path,
                { strokeDasharray: length, strokeDashoffset: length },
                {
                  strokeDashoffset: 0,
                  duration: 0.24,
                  delay: index * 0.07,
                  ease: 'power2.out',
                  onComplete: () => {
                    gsap.set(path, { clearProps: 'strokeDasharray,strokeDashoffset' });
                  },
                }
              );
              pipelineTweens.push(tween);
            });
          },
        });
      });

      const timelineThreads = gsap.utils.toArray<HTMLElement>(
        '.js-timeline-thread',
        root
      );
      if (timelineThreads.length > 0) {
        gsap.set(timelineThreads, { scaleY: 0, transformOrigin: 'top' });
        ScrollTrigger.batch(timelineThreads, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              scaleY: 1,
              duration: 0.65,
              stagger: 0.06,
              ease: 'power2.out',
              overwrite: true,
              clearProps: 'transform',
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
        pipelineTweens.forEach((tween) => tween.kill());
        gsap.set(gsap.utils.toArray<SVGPathElement>('.js-pipeline-trace', root), {
          clearProps: 'strokeDasharray,strokeDashoffset',
        });
        onSettled();
      }
    };
    motionQuery.addEventListener('change', handleMotionChange);

    onSettled();

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      ScrollTrigger.removeEventListener('refresh', onSettled);
      pipelineTweens.forEach((tween) => tween.kill());
      gsap.set(gsap.utils.toArray<SVGPathElement>('.js-pipeline-trace', root), {
        clearProps: 'strokeDasharray,strokeDashoffset',
      });
      ctx.revert();
    };
  }, [rootRef, onSettled]);
}
