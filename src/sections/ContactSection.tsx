import {
  ArrowUpRight,
  Code2,
  Download,
  Github,
  Linkedin,
  Mail,
  Terminal,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { RollUpText } from '../components/RollUpText';
import { PROFILE } from '../data/profile';

interface ContactRowItem {
  label: string;
  value: string;
  href: string;
  icon: LucideIcon;
  external: boolean;
}

const CONTACT_ROWS: ContactRowItem[] = [
  {
    label: 'GitHub',
    value: 'github.com/VenomousVoid',
    href: PROFILE.githubUrl,
    icon: Github,
    external: true,
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/in/aryan-mehta-050931382',
    href: PROFILE.linkedinUrl,
    icon: Linkedin,
    external: true,
  },
  {
    label: 'Email',
    value: PROFILE.email,
    href: `mailto:${PROFILE.email}`,
    icon: Mail,
    external: false,
  },
  {
    label: 'Resume',
    value: 'Download PDF',
    href: PROFILE.resumeUrl,
    icon: Download,
    external: true,
  },
  {
    label: 'LeetCode',
    value: 'leetcode.com/u/VenomExe',
    href: 'https://leetcode.com/u/VenomExe/',
    icon: Code2,
    external: true,
  },
  {
    label: 'Codeforces',
    value: 'codeforces.com/profile/Aryan_3141',
    href: 'https://codeforces.com/profile/Aryan_3141',
    icon: Terminal,
    external: true,
  },
  {
    label: 'CodeChef',
    value: 'codechef.com/users/aryan_mehta',
    href: 'https://www.codechef.com/users/aryan_mehta',
    icon: Trophy,
    external: true,
  },
];

export function ContactSection() {
  return (
    <footer
      id="contact"
      aria-labelledby="contact-heading"
      className="void-section relative z-10 w-full min-h-[100svh] flex flex-col bg-[rgba(10,10,11,0.94)] backdrop-blur-md border-t border-white/[0.1]"
    >
      <div className="flex-1 flex flex-col justify-center mx-auto w-full max-w-[1360px] px-5 sm:px-8 pt-24 pb-10">
        <div data-fluid-avoid className="pb-8">
          <div className="flex items-baseline gap-4">
            <span className="font-mono-code text-sm sm:text-base font-medium text-[#7CFF3A] tabular-nums shrink-0">
              05
            </span>
            <h2
              id="contact-heading"
              className="font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.02] font-semibold tracking-tight text-[#f1f3f5]"
            >
              {PROFILE.contact.heading}
            </h2>
          </div>
          <p className="mt-3 text-sm sm:text-base text-[#a1a8b3]">
            {PROFILE.contact.subtitle}
          </p>
        </div>

        <div
          data-fluid-avoid
          className="border-y border-white/[0.08] divide-y divide-white/[0.08]"
        >
          {CONTACT_ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <a
                key={row.label}
                href={row.href}
                target={row.external ? '_blank' : undefined}
                rel={row.external ? 'noopener noreferrer' : undefined}
                className="group flex items-center justify-between gap-4 min-h-[52px] py-3 px-2 -mx-2 rounded-lg hover:bg-white/[0.025] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7CFF3A]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Icon
                    className="w-4 h-4 sm:w-5 sm:h-5 text-[#8e96a3] group-hover:text-[#7CFF3A] shrink-0 transition-colors duration-200"
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm sm:text-base font-medium text-[#f1f3f5] w-24 sm:w-32 shrink-0">
                    <RollUpText>{row.label}</RollUpText>
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm text-[#9ca3af] group-hover:text-[#e4e6eb] truncate transition-colors duration-200">
                    {row.value}
                  </span>
                </div>

                <ArrowUpRight
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#767d89] group-hover:text-[#7CFF3A] shrink-0 transition-all duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </div>
      </div>

      <div className="w-full border-t border-white/[0.08]">
        <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-8 py-5 pr-20 2xl:pr-8 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#8e96a3]">
          <span>© 2026 {PROFILE.name}</span>
          <span className="font-display tracking-[0.07em] text-[#d4d8df]">
            {PROFILE.brand}
          </span>
        </div>
      </div>
    </footer>
  );
}
