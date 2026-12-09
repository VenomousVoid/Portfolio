import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ArrowUp } from 'lucide-react';

gsap.registerPlugin(CustomEase);
const ROLL_EASE = CustomEase.create('voidRoll', 'M0,0 C0.65,0 0.35,1 1,1');

interface BackToTopButtonProps {
  onVisibilityChange?: () => void;
}

export function BackToTopButton({ onVisibilityChange }: BackToTopButtonProps) {
  const [visible, setVisible] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const iconPrimaryRef = useRef<HTMLSpanElement | null>(null);
  const iconCloneRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > window.innerHeight * 0.7;
      setVisible((prev) => {
        if (prev !== next) {
          requestAnimationFrame(() => onVisibilityChange?.());
        }
        return next;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onVisibilityChange]);

  useEffect(() => {
    const btn = btnRef.current;
    const primary = iconPrimaryRef.current;
    const clone = iconCloneRef.current;
    if (!btn || !primary || !clone) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pendingLeave = false;
    const tl = gsap.timeline({
      paused: true,
      defaults: { duration: 0.25, ease: ROLL_EASE },
      onComplete: () => {
        if (pendingLeave) {
          pendingLeave = false;
          tl.reverse();
        }
      },
    });
    tl.to([primary, clone], { yPercent: -100 }, 0);

    const handleEnter = () => {
      pendingLeave = false;
      tl.play();
    };
    const handleLeave = () => {
      if (tl.isActive() && tl.progress() < 1) {
        pendingLeave = true;
      } else if (tl.progress() > 0) {
        tl.reverse();
      }
    };

    btn.addEventListener('pointerenter', handleEnter);
    btn.addEventListener('pointerleave', handleLeave);
    btn.addEventListener('focusin', handleEnter);
    btn.addEventListener('focusout', handleLeave);

    return () => {
      btn.removeEventListener('pointerenter', handleEnter);
      btn.removeEventListener('pointerleave', handleLeave);
      btn.removeEventListener('focusin', handleEnter);
      btn.removeEventListener('focusout', handleLeave);
      tl.kill();
    };
  }, []);

  const handleClick = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      aria-label="Back to top"
      data-fluid-avoid={visible ? '' : undefined}
      tabIndex={visible ? 0 : -1}
      className={`btn-secondary-void fixed bottom-6 right-6 z-30 inline-flex items-center justify-center w-12 h-12 rounded-full hover:!bg-[#0b0b0c] hover:!border-[#7CFF3A] hover:!text-[#7CFF3A] transition-[opacity,transform,background-color,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <span className="rollup-wrap w-5 h-5">
        <span ref={iconPrimaryRef} className="rollup-primary flex items-center justify-center w-5 h-5">
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </span>
        <span
          ref={iconCloneRef}
          className="rollup-clone flex items-center justify-center w-5 h-5"
          aria-hidden="true"
        >
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
