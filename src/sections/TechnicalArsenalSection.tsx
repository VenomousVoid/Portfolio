import { SectionHeading } from '../components/SectionHeading';
import { SKILL_GROUPS } from '../data/skills';

const BENTO_SPANS = [
  'md:col-span-6 lg:col-span-7',
  'md:col-span-6 lg:col-span-5',
  'md:col-span-3 lg:col-span-4',
  'md:col-span-3 lg:col-span-4',
  'md:col-span-6 lg:col-span-4',
];

export function TechnicalArsenalSection() {
  const allTechnologies = SKILL_GROUPS.flatMap((group) => group.items);
  const splitIdx = Math.floor(allTechnologies.length / 2);
  const reverseTechnologies = [
    ...allTechnologies.slice(splitIdx),
    ...allTechnologies.slice(0, splitIdx),
  ];

  return (
    <section
      id="arsenal"
      aria-labelledby="arsenal-heading"
      className="void-section min-h-[100svh] flex flex-col justify-center pt-20 pb-12 sm:pt-24 sm:pb-14"
    >
      <SectionHeading id="arsenal-heading" index="03" title="Technical Arsenal" />

      <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5 items-stretch">
        {SKILL_GROUPS.map((group, idx) => (
          <div
            key={group.id}
            data-fluid-avoid
            className={`js-reveal-card void-panel-interactive rounded-2xl p-5 sm:p-6 flex flex-col justify-start gap-4 ${
              BENTO_SPANS[idx] ?? 'md:col-span-3 lg:col-span-4'
            }`}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
              <div>
                <span className="font-mono-code text-2xl sm:text-[28px] font-medium text-[#7CFF3A] tabular-nums leading-none block">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-2.5 font-display text-lg sm:text-xl font-semibold tracking-tight text-[#f1f3f5]">
                  {group.category}
                </h3>
              </div>

              <span className="font-mono-code text-xs text-[#8e96a3] tabular-nums shrink-0 pt-1">
                {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            <ul className="flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li
                  key={item}
                  className="px-3 py-1.5 rounded-lg border border-white/12 bg-[#121316] text-xs sm:text-sm text-[#d4d8df] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7CFF3A] hover:text-[#7CFF3A] cursor-default"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div
        data-fluid-avoid
        aria-label="Technologies marquee"
        className="js-reveal-card mt-6 void-panel rounded-2xl py-6 sm:py-7 overflow-hidden space-y-3"
      >
        <div className="marquee-row overflow-hidden">
          <div className="marquee-track-left">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center gap-6 pr-6"
              >
                {allTechnologies.map((tech) => (
                  <span
                    key={`${dup}-${tech}`}
                    className="inline-flex items-center gap-6 shrink-0"
                  >
                    <span className="marquee-outline font-display text-2xl sm:text-4xl font-semibold uppercase tracking-wider whitespace-nowrap">
                      {tech}
                    </span>
                    <span className="font-mono-code text-sm text-[#7CFF3A]/60" aria-hidden="true">
                      /
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="marquee-row overflow-hidden">
          <div className="marquee-track-right">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center gap-6 pr-6"
              >
                {reverseTechnologies.map((tech) => (
                  <span
                    key={`${dup}-rev-${tech}`}
                    className="inline-flex items-center gap-6 shrink-0"
                  >
                    <span className="marquee-outline font-display text-2xl sm:text-4xl font-semibold uppercase tracking-wider whitespace-nowrap">
                      {tech}
                    </span>
                    <span className="font-mono-code text-sm text-white/25" aria-hidden="true">
                      ·
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
