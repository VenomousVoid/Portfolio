export interface TimelineStep {
  index: string;
  label: string;
  text: string;
}

export interface ProfileData {
  name: string;
  brand: string;
  tagline: string;
  supportingLine: string;
  avatarSrc: string;
  avatarAlt: string;
  resumeUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  email: string;
  about: {
    intro: string;
    focusLabel: string;
    focus: string;
    timeline: TimelineStep[];
  };
  contact: {
    heading: string;
    subtitle: string;
  };
}

export const PROFILE: ProfileData = {
  name: 'Aryan Mehta',
  brand: 'VENOMOUS VOID',
  tagline: 'Deep in the Venomous Void of Software Engineering.',
  supportingLine:
    'Exploring algorithms, building intelligent systems, and creating things for the web.',
  avatarSrc: '/avatar.jpg',
  avatarAlt: 'Black-and-white symbiote-style illustration',
  resumeUrl:
    'https://drive.google.com/uc?export=download&id=19RPkkuiK0NxPz0oI7Twee5AnRpoeha87',
  githubUrl: 'https://github.com/VenomousVoid',
  linkedinUrl: 'https://linkedin.com/in/aryan-mehta-050931382',
  email: 'mehtaaryan3141@gmail.com',
  about: {
    intro: "I'm Aryan Mehta.",
    focusLabel: 'Focus',
    focus:
      'DSA and competitive programming · Full-stack web development · Learning agentic and generative AI.',
    timeline: [
      {
        index: '01',
        label: 'Curiosity',
        text: 'I really liked maths as a kid, and later picked up an interest in physics.',
      },
      {
        index: '02',
        label: 'Direction',
        text: 'All of that led me to choose Computer Science.',
      },
      {
        index: '03',
        label: 'Campus',
        text: "I'm now a B.Tech (2025-2029) student at IIIT Vadodara.",
      },
      {
        index: '04',
        label: 'Community',
        text: 'My interest in coding led me to join the IIITV Coding Club.',
      },
      {
        index: '05',
        label: 'Now',
        text: 'I do DSA and competitive programming, and build full-stack web apps. Next I want to learn agentic AI and generative AI.',
      },
    ],
  },
  contact: {
    heading: "Let's connect.",
    subtitle: 'Links, code profiles, email, and resume.',
  },
};
