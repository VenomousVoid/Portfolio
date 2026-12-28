import { ArrowUpRight, Github } from 'lucide-react';
import { RollUpText } from '../components/RollUpText';
import { ProjectPipeline } from '../components/ProjectPipeline';
import { SectionHeading } from '../components/SectionHeading';
import {
  PROJECTS,
  PROJECTS_FOOTER,
  PROJECT_SECTION_LABELS,
} from '../data/projects';

export function ProjectsSection() {
  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="void-section min-h-0 md:min-h-[100svh] flex flex-col justify-center pt-12 pb-8 md:pt-16 md:pb-10 lg:pt-24 lg:pb-14"
    >
      <SectionHeading id="projects-heading" index="02" title="Projects" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8 items-stretch">
        {PROJECTS.map((project) => (
          <article
            key={project.id}
            data-fluid-avoid
            className="void-panel-interactive rounded-2xl p-5 md:p-7 lg:p-9 flex flex-col justify-between gap-6 md:gap-7"
          >
            <div>
              <h3 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f3f5]">
                {project.title}
              </h3>

              <p className="mt-2.5 text-base sm:text-lg text-[#b8bec9] leading-relaxed">
                {project.summary}
              </p>

              <div className="mt-5 space-y-4 sm:mt-6 sm:space-y-5">
                <section>
                  <h4 className="font-mono-code text-xs font-medium tracking-wide text-[#8e96a3]">
                    {PROJECT_SECTION_LABELS.whatItDoes}
                  </h4>
                  <ul className="mt-2 space-y-2 text-sm sm:text-[15px] text-[#a1a8b3]">
                    {project.whatItDoes.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-[0.55em] h-1.5 w-1.5 rounded-[1px] bg-white/40 shrink-0"
                        />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h4 className="font-mono-code text-xs font-medium tracking-wide text-[#8e96a3]">
                    {PROJECT_SECTION_LABELS.howItsBuilt}
                  </h4>
                  <ProjectPipeline id={project.id} pipeline={project.pipeline} />
                  <ul className="mt-2 space-y-2 text-sm sm:text-[15px] text-[#a1a8b3]">
                    {project.howItsBuilt.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-[0.55em] h-1.5 w-1.5 rounded-[1px] bg-white/40 shrink-0"
                        />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {project.tech.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-white/10 bg-white/[0.025] px-2.5 py-1 text-xs text-[#c8cdd6]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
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
                className="btn-secondary-void group inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium hover:!border-[#7CFF3A] hover:!bg-[#7CFF3A] hover:!text-[#0b0b0c] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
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
        className="js-reveal-card mt-4 md:mt-6 lg:mt-8 rounded-2xl border border-dashed border-white/15 bg-[#0a0a0b]/82 px-5 py-4 md:px-7 md:py-5 lg:px-9 lg:py-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <a
            href={PROJECTS_FOOTER.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 font-display text-lg sm:text-xl font-medium text-[#f1f3f5] hover:text-[#7CFF3A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CFF3A]"
          >
            <RollUpText>{PROJECTS_FOOTER.linkLabel}</RollUpText>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
          <span className="text-sm sm:text-[15px] text-[#8e96a3]">
            {PROJECTS_FOOTER.note}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono-code text-xs text-[#a1a8b3]" aria-hidden="true">
          <span>_</span>
          <span className="mono-cursor-blink inline-block w-2 h-4 bg-[#a1a8b3]" />
        </div>
      </div>
    </section>
  );
}
