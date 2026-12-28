import { SectionHeading } from '../components/SectionHeading';
import { PROFILE } from '../data/profile';

export function AboutSection() {
  const steps = PROFILE.about.timeline;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="void-section min-h-0 md:min-h-[100svh] flex flex-col justify-center py-12 md:py-16 lg:py-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,0.85fr)_1.35fr] gap-8 lg:gap-12 items-start">
        <div
          data-fluid-avoid
          className="js-reveal-card void-panel rounded-2xl p-5 md:p-7 lg:p-9 lg:sticky lg:top-24"
        >
          <SectionHeading id="about-heading" index="01" title="About" />
          <div className="mb-6">
            <p className="font-mono-code text-xs font-medium tracking-wide text-[#8e96a3]">
              {PROFILE.about.focusLabel}
            </p>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#a1a8b3]">
              {PROFILE.about.focus}
            </p>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#d4d8df]">
            {PROFILE.about.intro}
          </p>
        </div>

        <div
          data-fluid-avoid
          className="void-panel rounded-2xl p-5 md:p-7 lg:p-10"
        >
          <ol className="relative">
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              return (
                <li
                  key={step.index}
                  className={`js-timeline-step relative pl-8 ${isLast ? 'pb-0' : 'pb-6 md:pb-8'}`}
                >
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="js-timeline-thread about-timeline-thread absolute left-[5px] top-[17px] bottom-[-6px] w-px origin-top"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="about-timeline-marker absolute left-0 top-[2.5px] md:top-1 h-[11px] w-[11px] rounded-[2px] border bg-[#0a0a0b]"
                  />
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-code text-xs sm:text-sm font-medium text-[#8e96a3] tabular-nums">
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
