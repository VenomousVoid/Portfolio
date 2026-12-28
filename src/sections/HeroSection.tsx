import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { RollUpText } from '../components/RollUpText';

interface HeroSectionProps {
  onLayoutChange?: () => void;
}

export function HeroSection({ onLayoutChange }: HeroSectionProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const textBlockRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLDivElement | null>(null);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    const textBlock = textBlockRef.current;
    const rightCol = rightColRef.current;
    if (!grid || !textBlock || !rightCol) return;

    const syncAvatarSize = () => {
      const textHeight = Math.round(textBlock.getBoundingClientRect().height);
      const colWidth = Math.floor(rightCol.getBoundingClientRect().width);
      const viewportLimit = Math.max(320, window.innerHeight - 104);
      const targetHeight = Math.round(textHeight * 1.15);
      const clampedHeight = Math.max(460, Math.min(targetHeight, 520));
      const finalSize = Math.min(clampedHeight, colWidth > 0 ? colWidth : clampedHeight, viewportLimit);

      grid.style.setProperty('--hero-avatar-size', `${Math.max(280, finalSize)}px`);
      onLayoutChange?.();
    };

    syncAvatarSize();

    window.addEventListener('resize', syncAvatarSize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncAvatarSize) : null;
    ro?.observe(textBlock);
    ro?.observe(rightCol);

    return () => {
      window.removeEventListener('resize', syncAvatarSize);
      ro?.disconnect();
    };
  }, [onLayoutChange]);

  const handleExploreClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('projects');
    if (!target) return;
    e.preventDefault();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleAvatarEnter = () => {
    if (!avatarImgRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(avatarImgRef.current, {
      scale: 1.035,
      filter: 'contrast(1.08)',
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleAvatarLeave = () => {
    if (!avatarImgRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(avatarImgRef.current, {
      scale: 1,
      filter: 'contrast(1)',
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="void-section min-h-0 md:min-h-[100svh] flex items-center pt-16 pb-8 sm:pt-20 sm:pb-10 lg:pt-24 lg:pb-12"
    >
      <div
        ref={gridRef}
        className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,59fr)_minmax(0,41fr)] items-center gap-6 md:gap-8 lg:gap-12"
      >
        <div
          ref={textBlockRef}
          data-fluid-avoid
          data-fluid-avoid-pad="24"
          className="w-full"
        >
          <p className="js-hero-kicker font-mono-code text-xs sm:text-sm font-medium tracking-wider text-[#7CFF3A] mb-5">
            {PROFILE.name}
          </p>

          <h1
            id="hero-heading"
            className="js-hero-ink-reveal font-display text-[clamp(2.25rem,3.9vw,3.9rem)] font-semibold tracking-[-0.025em] leading-[1.02] [text-wrap:balance] text-[#f1f3f5]"
          >
            <span className="lg:block">Deep in the Venomous Void</span>{' '}
            <span className="lg:block">of Software Engineering.</span>
          </h1>

          <p className="js-hero-reveal mt-6 text-[15px] sm:text-[17px] text-[#a1a8b3] leading-relaxed max-w-[46ch]">
            {PROFILE.supportingLine}
          </p>

          <div className="js-hero-reveal mt-9">
            <a
              href="#projects"
              onClick={handleExploreClick}
              className="btn-primary-void group inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0b]"
            >
              <RollUpText>Explore My Work</RollUpText>
              <ArrowDown
                className="hero-cta-arrow w-4 h-4 transition-transform duration-200 group-hover:translate-y-1 group-focus-visible:translate-y-1 group-active:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        <div ref={rightColRef} className="w-full flex justify-center lg:justify-end">
          <div
            data-fluid-avoid
            data-fluid-avoid-pad="24"
            onMouseEnter={handleAvatarEnter}
            onMouseLeave={handleAvatarLeave}
            className="js-hero-reveal relative h-[140px] w-[140px] lg:w-[var(--hero-avatar-size,480px)] lg:h-[var(--hero-avatar-size,480px)] rounded-2xl border border-white/[0.1] bg-[#0a0a0b] overflow-hidden shrink-0"
          >
            {!imgFailed ? (
              <img
                ref={avatarImgRef}
                src={PROFILE.avatarSrc}
                alt={PROFILE.avatarAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-left-top will-change-transform"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4 text-center text-sm text-[#a1a8b3]">
                {PROFILE.brand}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
