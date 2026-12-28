import { ArrowUpRight } from 'lucide-react';
import { RollUpText } from '../components/RollUpText';
import { SectionHeading } from '../components/SectionHeading';
import { COMPETITIVE_PROFILES } from '../data/competitive';

export function CompetitiveSection() {
  return (
    <section
      id="competitive"
      aria-labelledby="competitive-heading"
      className="void-section min-h-0 md:min-h-[100svh] flex flex-col justify-center py-12 md:py-16 lg:py-32"
    >
      <SectionHeading
        id="competitive-heading"
        index="04"
        title="Competitive Programming"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 lg:gap-6 items-stretch">
        {COMPETITIVE_PROFILES.map((item) => (
          <div
            key={item.id}
            data-fluid-avoid
            className="js-reveal-card void-panel-interactive rounded-2xl p-5 md:p-6 lg:p-8 flex flex-col justify-between gap-5 md:gap-7"
          >
            <div>
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#f1f3f5]">
                  {item.platform}
                </h3>
                <span className="font-mono-code text-xs sm:text-sm font-medium text-[#a1a8b3]">
                  {item.rank}
                </span>
              </div>

              <div className="mt-6">
                <p className="text-xs sm:text-sm font-medium text-[var(--void-accent-muted)]">
                  {item.ratingLabel}
                </p>
                <p className="mt-1.5 font-display text-[clamp(3rem,6vw,4.25rem)] leading-none font-semibold tracking-tight text-[#f1f3f5] tabular-nums">
                  {item.ratingValue}
                </p>
                {item.extraStat && (
                  <p className="mt-2.5 font-mono-code text-xs sm:text-sm text-[#a1a8b3] tabular-nums">
                    {item.extraStat}
                  </p>
                )}
              </div>
            </div>

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${item.platform} profile for ${item.handle}`}
              className="group inline-flex items-center justify-between gap-2 min-h-[44px] pt-4 border-t border-white/[0.08] text-xs sm:text-sm font-mono-code text-[#b8bec9] hover:text-[#7CFF3A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A] rounded"
            >
              <RollUpText>{`@${item.handle}`}</RollUpText>
              <ArrowUpRight
                className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
