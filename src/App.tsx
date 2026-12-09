import { useEffect, useRef, useState } from 'react';
import { DEFAULT_FLUID_CONFIG, type FluidConfig } from './graphics/FluidSimulation';
import { useFluid } from './hooks/useFluid';
import { usePortfolioMotion } from './hooks/usePortfolioMotion';
import { Navbar } from './components/Navbar';
import { BackToTopButton } from './components/BackToTopButton';
import { DebugControls } from './components/DebugControls';
import { HeroSection } from './sections/HeroSection';
import { AboutSection } from './sections/AboutSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { TechnicalArsenalSection } from './sections/TechnicalArsenalSection';
import { CompetitiveSection } from './sections/CompetitiveSection';
import { ContactSection } from './sections/ContactSection';

function hasDebugQueryParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('debug') === '1';
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [config, setConfig] = useState<FluidConfig>(DEFAULT_FLUID_CONFIG);
  const [showDebug, setShowDebug] = useState<boolean>(hasDebugQueryParam);
  const [isOpen, setIsOpen] = useState(true);

  const { resetGraph, refreshAvoidRects } = useFluid(containerRef, config);

  usePortfolioMotion(contentRef, refreshAvoidRects);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'd' || e.key === 'D') {
        setShowDebug((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    refreshAvoidRects();
  }, [showDebug, isOpen, refreshAvoidRects]);

  const updateField = <K extends keyof FluidConfig>(key: K, value: FluidConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setConfig(DEFAULT_FLUID_CONFIG);
    resetGraph();
  };

  return (
    <div ref={contentRef} className="relative min-h-screen">
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />

      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1360px] px-5 sm:px-8">
        <HeroSection onLayoutChange={refreshAvoidRects} />
        <AboutSection />
        <ProjectsSection />
        <TechnicalArsenalSection />
        <CompetitiveSection />
      </main>

      <ContactSection />

      <BackToTopButton onVisibilityChange={refreshAvoidRects} />

      {showDebug && (
        <DebugControls
          config={config}
          isOpen={isOpen}
          onToggleOpen={() => setIsOpen((v) => !v)}
          onUpdateField={updateField}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
