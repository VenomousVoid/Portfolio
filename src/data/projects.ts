export interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  pipeline: ProjectPipelineData;
  tech: string[];
  whatItDoes: string[];
  howItsBuilt: string[];
  githubUrl: string;
  liveUrl: string;
}

export type ProjectPipelineData =
  | {
      kind: 'loop';
      steps: readonly [string, string, string, string];
      returnLabel: string;
    }
  | {
      kind: 'linear';
      steps: readonly [string, string, string, string];
    };

export const PROJECT_SECTION_LABELS = {
  whatItDoes: 'What it does',
  howItsBuilt: "How it's built",
};

export const PROJECTS_FOOTER = {
  linkLabel: 'More projects on GitHub',
  note: 'New work lands here first.',
  url: 'https://github.com/VenomousVoid',
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'ai-code-reviewer',
    title: 'AI Code Reviewer',
    summary: 'A GitHub App I built and deployed.',
    pipeline: {
      kind: 'loop',
      steps: [
        'Pull Request',
        'Code Context',
        'Job Queue',
        'Gemini Review',
      ],
      returnLabel: 'validated comments',
    },
    tech: ['React', 'TypeScript', 'Express.js', 'PostgreSQL', 'Prisma', 'Gemini API'],
    whatItDoes: [
      'Reviews TypeScript and JavaScript pull requests with Google Gemini.',
      'Publishes validated, actionable review comments.',
    ],
    howItsBuilt: [
      'GitHub App authentication, webhook handling and repository integration',
      'AST- and diff-based code-context extraction with ts-morph and parse-diff',
      'PostgreSQL-backed job queue',
      'AES-256-GCM encryption for user-provided API keys',
    ],
    githubUrl: 'https://github.com/VenomousVoid/AI-Code-Reviewer',
    liveUrl: 'https://ai-code-reviewer-gamma-sandy.vercel.app',
  },
  {
    id: 'resume-ai',
    title: 'ResumeAI',
    summary: 'An AI-powered resume analyzer I built and deployed.',
    pipeline: {
      kind: 'linear',
      steps: [
        'PDF Upload',
        'Parse & Validate',
        'Gemini',
        'ATS Report',
      ],
    },
    tech: ['React', 'Node.js', 'Express.js', 'Tailwind CSS', 'Gemini API'],
    whatItDoes: [
      'Analyzes PDF resumes to generate 0–100 ATS compatibility scores, formatting feedback, keyword recommendations and missing-skill insights.',
    ],
    howItsBuilt: [
      'PDF ingestion with Multer and unpdf (in-memory, validated, size-limited)',
      'Structured Gemini prompts with JSON response handling',
      'Express rate limiting and server-side request validation',
    ],
    githubUrl: 'https://github.com/VenomousVoid/ResumeAI',
    liveUrl: 'https://resume-ai-beige-pi.vercel.app/',
  },
];
