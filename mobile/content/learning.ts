export type CourseLevel = 'Beginner' | 'Advanced';

export interface Course {
  id: string;
  title: string;
  author: string;
  description: string;
  level: CourseLevel;
  lessonsCount: number;
  durationHours: number;
}

export const COURSES: Course[] = [
  {
    id: 'beginner-masterclass',
    title: 'Comprehensive Beginner',
    author: 'SavannaFX',
    description: 'A structured introduction to the forex market, covering the fundamentals you need before you place a trade.',
    level: 'Beginner',
    lessonsCount: 11,
    durationHours: 3,
  },
  {
    id: 'goat-strategy',
    title: 'The GOAT Strategy',
    author: 'SavannaFX',
    description: 'An advanced approach built on confluence, for traders who want to wait for several signals to agree before acting.',
    level: 'Advanced',
    lessonsCount: 20,
    durationHours: 4,
  },
];

export interface Lesson {
  id: string;
  principle: string;
  summary: string;
  title: string;
  body: string[];
  practice: string;
}

/** Short lessons built on the four SavannaFX principles. */
export const LESSONS: Lesson[] = [
  {
    id: 'discipline',
    principle: 'Discipline',
    summary: 'Develop a repeatable process.',
    title: 'Write the plan before the trade',
    body: [
      'A trading plan records why you are entering, where you will exit if you are wrong, and how much of your account you are prepared to lose.',
      'Deciding this in advance keeps the choice out of the moment, when price is moving and emotions run higher.',
    ],
    practice: 'Before your next trade, write down the entry, stop loss and target. Review afterwards whether you followed them.',
  },
  {
    id: 'awareness',
    principle: 'Awareness',
    summary: 'Understand context and risk.',
    title: 'Size every position to your risk',
    body: [
      'Position size links your stop loss to your account. A wider stop calls for a smaller position if you want to keep the amount at risk the same.',
      'Leverage magnifies losses as well as gains, so the size of a trade matters as much as its direction.',
    ],
    practice: 'Use the calculator to see how a wider stop changes the position size for the same risk.',
  },
  {
    id: 'patience',
    principle: 'Patience',
    summary: 'Wait for the right moment.',
    title: 'Sitting out is also a decision',
    body: [
      'Markets are open around the clock on weekdays, but conditions that fit your plan appear far less often.',
      'Chasing a move after it has started usually means a worse entry and a wider stop. Missing a trade costs nothing.',
    ],
    practice: 'Note one trade you chose not to take this week and the reason you passed.',
  },
  {
    id: 'adaptability',
    principle: 'Adaptability',
    summary: 'Respond to changing conditions.',
    title: 'Check the calendar before you act',
    body: [
      'Interest rate decisions, inflation figures and jobs reports can move prices sharply and widen spreads within seconds.',
      'An approach that suits a quiet range may behave very differently in a fast, news-driven market.',
    ],
    practice: 'Open the economic calendar and find the next high-impact release for a pair you follow.',
  },
];
