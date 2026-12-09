import { SectionHeading } from '../components/SectionHeading';
import { PROFILE } from '../data/profile';

export function AboutSection() {
  const steps = PROFILE.about.timeline;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="void-section min-h-[100svh] flex flex-col justify-center py-20 sm:py-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,0.85fr)_1.35fr] gap-8 lg:gap-12 items-start">
        <div
          data-fluid-avoid
          className="js-reveal-card void-panel rounded-2xl p-7 sm:p-9 lg:sticky lg:top-24"
        >
          <SectionHeading id="about-heading" index="01" title="About" />
          <p className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#d4d8df]">
            {PROFILE.about.intro}
          </p>
        </div>

        <div
          data-fluid-avoid
          className="void-panel rounded-2xl p-7 sm:p-10"
        >
          <ol className="relative">
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              return (
                <li
                  key={step.index}
                  className={`js-timeline-step relative pl-8 ${isLast ? 'pb-0' : 'pb-8'}`}
                >
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[5px] top-[17px] bottom-[-6px] w-px bg-white/[0.14]"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-[6px] h-[11px] w-[11px] rounded-[2px] border border-[#7CFF3A] bg-[#0a0a0b]"
                  />
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-code text-xs sm:text-sm font-medium text-[#7CFF3A] tabular-nums">
                      {step.index}
                    </span>
                    <span className="font-mono-code text-xs sm:text-sm font-medium tracking-wide text-[#f1f3f5]">
                      {step.label}
                    </span>
                  </div>
                  <p className="mt-2 text-base sm:text-[17px] text-[#c8cdd6] leading-relaxed">
                    {step.text}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
