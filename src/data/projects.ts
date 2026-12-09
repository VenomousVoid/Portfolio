export interface ProjectItem {
  id: string;
  title: string;
  tech: string[];
  description: string;
  highlights: string[];
  githubUrl: string;
  liveUrl: string;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'ai-code-reviewer',
    title: 'AI Code Reviewer',
    tech: ['React', 'TypeScript', 'Express.js', 'PostgreSQL', 'Prisma', 'Gemini API'],
    description:
      'A GitHub App that reviews TypeScript and JavaScript pull requests with Google Gemini and publishes validated, actionable review comments.',
    highlights: [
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
    tech: ['React', 'Node.js', 'Express.js', 'Tailwind CSS', 'Gemini API'],
    description:
      'An AI-powered resume analyzer that generates 0–100 ATS compatibility scores, formatting feedback, keyword recommendations and missing-skill insights from PDF resumes.',
    highlights: [
      'PDF ingestion with Multer and unpdf (in-memory, validated, size-limited)',
      'Structured Gemini prompts with JSON response handling',
      'Express rate limiting and server-side request validation',
    ],
    githubUrl: 'https://github.com/VenomousVoid/ResumeAI',
    liveUrl: 'https://resume-ai-beige-pi.vercel.app/',
  },
];
