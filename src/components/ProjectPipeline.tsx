import type { ProjectPipelineData } from '../data/projects';

interface ProjectPipelineProps {
  id: string;
  pipeline: ProjectPipelineData;
}

function PipelineConnectors({
  id,
  pipeline,
}: ProjectPipelineProps) {
  const markerId = `${id}-pipeline-arrow`;
  const isLoop = pipeline.kind === 'loop';

  return (
    <svg
      className="project-pipeline-connectors pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 400 88"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="4"
          markerHeight="4"
          refX="3.5"
          refY="2"
          viewBox="0 0 4 4"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path d="M 0 0 L 4 2 L 0 4 Z" fill="#8fb879" fillOpacity="0.5" />
        </marker>
      </defs>
      <g
        className="project-pipeline-connectors-wide"
        fill="none"
        stroke="#8fb879"
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="js-pipeline-trace" d="M 91 56 H 109" markerEnd={`url(#${markerId})`} />
        <path className="js-pipeline-trace" d="M 191 56 H 209" markerEnd={`url(#${markerId})`} />
        <path className="js-pipeline-trace" d="M 291 56 H 309" markerEnd={`url(#${markerId})`} />
        {isLoop && (
          <>
            <path className="js-pipeline-trace" d="M 350 40 V 8 H 236" />
            <path className="js-pipeline-trace" d="M 164 8 H 50 V 40" markerEnd={`url(#${markerId})`} />
          </>
        )}
      </g>
      <g
        className="project-pipeline-connectors-narrow"
        fill="none"
        stroke="#8fb879"
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="js-pipeline-trace" d="M 171 26 H 189" markerEnd={`url(#${markerId})`} />
        <path className="js-pipeline-trace" d="M 274.5 40 L 171 50" markerEnd={`url(#${markerId})`} />
        <path className="js-pipeline-trace" d="M 171 64 H 189" markerEnd={`url(#${markerId})`} />
        {isLoop && (
          <>
            <path className="js-pipeline-trace" d="M 274.5 50 V 4 H 232" />
            <path className="js-pipeline-trace" d="M 128 4 H 85.5 V 12" markerEnd={`url(#${markerId})`} />
          </>
        )}
      </g>
    </svg>
  );
}

export function ProjectPipeline({ id, pipeline }: ProjectPipelineProps) {
  const isLoop = pipeline.kind === 'loop';

  return (
    <div
      className="project-pipeline relative mt-2 mb-1 h-[88px] w-full"
      role="group"
      aria-label="Project pipeline"
    >
      <PipelineConnectors id={id} pipeline={pipeline} />
      {isLoop && (
        <span className="project-pipeline-return absolute z-10" aria-hidden="true">
          {pipeline.returnLabel}
        </span>
      )}
      <ol className="project-pipeline-nodes absolute m-0 list-none p-0">
        {pipeline.steps.map((step) => (
          <li key={step} className="project-pipeline-node">
            {step}
          </li>
        ))}
        {isLoop && <li className="sr-only">{pipeline.returnLabel} back to Pull Request</li>}
      </ol>
    </div>
  );
}
