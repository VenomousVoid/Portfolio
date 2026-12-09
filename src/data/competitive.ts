export interface CompetitiveProfile {
  id: string;
  platform: string;
  rank: string;
  ratingLabel: string;
  ratingValue: string;
  extraStat?: string;
  handle: string;
  url: string;
}

export const COMPETITIVE_PROFILES: CompetitiveProfile[] = [
  {
    id: 'leetcode',
    platform: 'LeetCode',
    rank: 'Knight',
    ratingLabel: 'Contest Rating',
    ratingValue: '1,877',
    extraStat: '616 problems solved',
    handle: 'VenomExe',
    url: 'https://leetcode.com/u/VenomExe/',
  },
  {
    id: 'codechef',
    platform: 'CodeChef',
    rank: '3-star',
    ratingLabel: 'Rating',
    ratingValue: '1,632',
    handle: 'aryan_mehta',
    url: 'https://www.codechef.com/users/aryan_mehta',
  },
  {
    id: 'codeforces',
    platform: 'Codeforces',
    rank: 'Pupil',
    ratingLabel: 'Rating',
    ratingValue: '1,346',
    handle: 'Aryan_3141',
    url: 'https://codeforces.com/profile/Aryan_3141',
  },
];
