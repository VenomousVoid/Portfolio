import { useEffect, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { RollUpText } from './RollUpText';

interface NavLinkItem {
  id: string;
  label: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'arsenal', label: 'Arsenal' },
  { id: 'competitive', label: 'Competitive' },
  { id: 'contact', label: 'Contact' },
];

const OBSERVED_SECTIONS = ['hero', 'about', 'projects', 'arsenal', 'competitive', 'contact'];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const elements = OBSERVED_SECTIONS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleRatios.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(entry.target.id);
          }
        });

        let bestId = '';
        let bestRatio = -1;
        visibleRatios.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });

        if (bestId) {
          setActiveSection(bestId);
        }
      },
      {
        rootMargin: '-25% 0px -35% 0px',
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    setMobileOpen(false);
  };

  return (
    <header
      data-fluid-avoid
      className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#0a0a0b]/85 backdrop-blur-md border-b border-white/[0.09]'
          : 'bg-[#0a0a0b]/60 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          <a
            href="#hero"
            onClick={(e) => handleNavClick(e, 'hero')}
            className="font-display text-sm sm:text-[15px] font-semibold tracking-[0.07em] text-[#f1f3f5] whitespace-nowrap shrink-0 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] rounded px-0"
          >
            {PROFILE.brand}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => handleNavClick(e, link.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-px after:bg-[#7CFF3A] after:origin-left after:transition-transform after:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] rounded ${
                    isActive
                      ? 'text-[#7CFF3A] after:scale-x-100'
                      : 'text-[#8e96a3] hover:text-[#f1f3f5] after:scale-x-0 hover:after:scale-x-100'
                  }`}
                >
                  <RollUpText>{link.label}</RollUpText>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary-void group hidden sm:inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-medium hover:!border-[#7CFF3A]/70 hover:!text-[#7CFF3A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <RollUpText>Resume</RollUpText>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-lg text-[#d4d8df] hover:text-white hover:bg-white/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-white/[0.08] py-3 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => handleNavClick(e, link.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex items-center justify-between min-h-[44px] px-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] ${
                    isActive
                      ? 'text-[#7CFF3A] bg-white/[0.04]'
                      : 'text-[#9ca3af] hover:text-[#f1f3f5] hover:bg-white/[0.03]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="font-mono-code text-[11px] text-[#7CFF3A]">
                      Active
                    </span>
                  )}
                </a>
              );
            })}
            <a
              href={PROFILE.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:hidden flex items-center gap-2 min-h-[44px] px-2 rounded-lg text-sm font-medium text-[#a1a8b3] hover:text-[#7CFF3A] hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Resume</span>
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
