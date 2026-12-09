import { ArrowUpRight, Github } from 'lucide-react';
import { RollUpText } from '../components/RollUpText';
import { SectionHeading } from '../components/SectionHeading';
import { PROJECTS } from '../data/projects';

export function ProjectsSection() {
  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="void-section min-h-[100svh] flex flex-col justify-center pt-20 pb-12 sm:pt-24 sm:pb-14"
    >
      <SectionHeading id="projects-heading" index="02" title="Projects" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
        {PROJECTS.map((project) => (
          <article
            key={project.id}
            data-fluid-avoid
            className="js-reveal-card void-panel-interactive rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-7"
          >
            <div>
              <h3 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f3f5]">
                {project.title}
              </h3>

              <p className="mt-2.5 font-mono-code text-xs sm:text-[13px] text-[#9ca3af] leading-relaxed">
                {project.tech.join(' · ')}
              </p>

              <p className="mt-5 text-[15px] sm:text-base text-[#d0d5dd] leading-[1.68]">
                {project.description}
              </p>

              <ul className="mt-6 space-y-2.5 text-sm sm:text-[15px] text-[#a1a8b3]">
                {project.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[0.55em] h-1.5 w-1.5 rounded-[1px] bg-[#7CFF3A] shrink-0"
                    />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-3.5">
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-void group inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
              >
                <Github className="w-4 h-4" aria-hidden="true" />
                <RollUpText>GitHub</RollUpText>
              </a>

              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-void group inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium !border-[#7CFF3A]/40 !text-[#7CFF3A] hover:!border-[#7CFF3A] hover:!bg-[#7CFF3A] hover:!text-[#0b0b0c] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
              >
                <RollUpText>Live Deployment</RollUpText>
                <ArrowUpRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>
          </article>
        ))}
      </div>

      <div
        data-fluid-avoid
        className="js-reveal-card mt-6 lg:mt-8 rounded-2xl border border-dashed border-white/15 bg-[#0a0a0b]/82 px-7 py-5 sm:px-9 sm:py-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-lg sm:text-xl font-medium text-[#f1f3f5]">
            More to come
          </span>
          <span className="text-sm sm:text-[15px] text-[#8e96a3]">
            New projects are on the way.
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono-code text-xs text-[#7CFF3A]" aria-hidden="true">
          <span>_</span>
          <span className="mono-cursor-blink inline-block w-2 h-4 bg-[#7CFF3A]" />
        </div>
      </div>
    </section>
  );
}
