export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'languages',
    category: 'Languages',
    items: ['C', 'C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'SQL', 'HTML5', 'CSS3'],
  },
  {
    id: 'frameworks',
    category: 'Frameworks & Libraries',
    items: ['React', 'Node.js', 'Express.js', 'Tailwind CSS', 'Prisma', 'Zod'],
  },
  {
    id: 'databases-apis',
    category: 'Databases & APIs',
    items: ['PostgreSQL', 'Neon', 'RESTful APIs', 'Google Gemini API', 'GitHub Apps'],
  },
  {
    id: 'concepts',
    category: 'Core Concepts',
    items: [
      'Data Structures & Algorithms',
      'OOP',
      'Problem Solving',
      'Competitive Programming',
    ],
  },
  {
    id: 'testing-tools',
    category: 'Testing & Tools',
    items: ['Vitest', 'Supertest', 'Git', 'GitHub', 'Vite', 'Render', 'Vercel'],
  },
];
