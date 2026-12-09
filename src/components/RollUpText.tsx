import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
const ROLL_EASE = CustomEase.create('voidRoll', 'M0,0 C0.65,0 0.35,1 1,1');

interface RollUpTextProps {
  children: string;
  className?: string;
}

export function RollUpText({ children, className = '' }: RollUpTextProps) {
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const primaryRef = useRef<HTMLSpanElement | null>(null);
  const cloneRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const primary = primaryRef.current;
    const clone = cloneRef.current;
    if (!wrap || !primary || !clone) return;

    const trigger = wrap.closest('a, button, .rollup-trigger') ?? wrap;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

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

    trigger.addEventListener('pointerenter', handleEnter);
    trigger.addEventListener('pointerleave', handleLeave);
    trigger.addEventListener('focusin', handleEnter);
    trigger.addEventListener('focusout', handleLeave);

    return () => {
      trigger.removeEventListener('pointerenter', handleEnter);
      trigger.removeEventListener('pointerleave', handleLeave);
      trigger.removeEventListener('focusin', handleEnter);
      trigger.removeEventListener('focusout', handleLeave);
      tl.kill();
    };
  }, [children]);

  return (
    <span ref={wrapRef} className={`rollup-wrap ${className}`}>
      <span ref={primaryRef} className="rollup-primary">
        {children}
      </span>
      <span ref={cloneRef} className="rollup-clone" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
