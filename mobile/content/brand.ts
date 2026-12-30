/**
 * Brand and product copy, taken from the website (src/components/landing/content.ts)
 * and trimmed where mobile layouts are tighter. Keep the two in step.
 */

export const BRAND = {
  signature: 'Built for the prepared.',
  homeHeadline: 'Trade with intent.',
  hero: ['Become a', 'better trader.'],
  promise: 'One place to grow as a trader.',
  cta: 'Get started',
  principlesTitle: 'Four principles for every trader.',
} as const;

export interface Offering {
  name: string;
  /** One-line promise, used in lists. */
  headline: string;
  /** Page heading on the website. */
  title?: string;
  text: string;
  cta: string;
}

export const OFFERINGS = {
  courses: {
    name: 'Courses',
    headline: 'Learn how trading works.',
    text: 'Understand the fundamentals, market behaviour, strategy and risk at a level that fits your experience.',
    cta: 'Explore courses',
  },
  analysis: {
    name: 'Analysis',
    headline: 'Understand what moves the market.',
    title: "Understand what's moving the market.",
    text: 'Explore market perspectives and the factors that may influence price movements.',
    cta: 'View analysis',
  },
  signals: {
    name: 'Signals',
    headline: 'Find trade ideas worth evaluating.',
    title: 'Explore trade ideas.',
    text: 'Discover potential setups and assess them against your own understanding and risk limits.',
    cta: 'View signals',
  },
  tools: {
    name: 'Risk tools',
    headline: 'Know what is at stake.',
    title: 'See what is at stake.',
    text: 'See how your account balance, planned risk and stop-loss distance affect the size of a position.',
    cta: 'Try the risk calculator',
  },
  mentorship: {
    name: 'Mentorship',
    headline: 'Improve with expert guidance.',
    title: 'Develop your trading approach.',
    text: 'Get guidance, feedback and a fresh perspective to help develop your knowledge and trading process.',
    cta: 'Enquire about mentorship',
  },
  events: {
    name: 'Events',
    headline: 'Learn with other traders.',
    text: 'Meet other traders through education, discussions and community experiences.',
    cta: 'Discover events',
  },
} satisfies Record<string, Offering>;

export const ONE_ON_ONE = {
  name: 'One-on-one mentorship',
  headline: 'Private guidance from a mentor.',
  text: 'Learn through guidance, feedback and structured conversations that help you build your own process.',
} as const;

export const TIPS = { name: 'Tips and quotes', headline: 'Reminders for a steady process.', text: 'Short reminders to keep your process steady.' } as const;

export const CALCULATOR_NOTE =
  'This is an estimate based on your inputs. Actual losses can differ because of price changes, execution, fees and slippage.';

export const BROKERS = {
  title: 'More than leads.\nBetter-equipped traders.',
  text: 'Reach traders in Tanzania and East Africa with a partner that goes beyond referrals.',
  cta: 'Discuss a partnership',
  subject: 'Broker partnership enquiry',
} as const;

export const SIGNAL_PASS = { eyebrow: 'Signal pass', headline: OFFERINGS.signals.headline, title: 'Choose your pass' } as const;
