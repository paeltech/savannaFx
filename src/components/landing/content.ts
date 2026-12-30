import type { ThemeName } from "@shared/constants/colors";

export const CTA_LABEL = "Get started";
export const CONTACT_EMAIL = "info@savannafx.co";
export const CONTACT_PHONE = { href: "tel:+255716885996", label: "+255 716 885 996" };
export const BROKERS_PATH = "/brokers";
export const ABOUT_PATH = "/about";
export const BRAND_SIGNATURE = "Built for the prepared.";
export const TRADER_PROPOSITION = "One place to learn, prepare and grow as a trader.";

export const ENQUIRY_PATH = `/dashboard/enquiry?subject=${encodeURIComponent("Question before joining SavannaFX")}`;

export interface PageMeta {
  title: string;
  description: string;
}

/** `home` must match index.html and the manifest in vite.config.ts. */
export const META = {
  home: {
    title: "SavannaFX — Forex Education, Analysis, Signals & Trading Tools",
    description:
      "New to forex or already trading? Explore courses, market analysis, signals, risk tools and mentorship in one place.",
  },
  brokers: {
    title: "SavannaFX — Broker Partnerships in Tanzania & East Africa",
    description:
      "Connect with local traders through education-led acquisition, onboarding support, community and ongoing engagement.",
  },
  about: {
    title: "About SavannaFX — Built for the Prepared",
    description:
      "A Tanzania-rooted trader development platform inspired by the African savanna, uniting knowledge, tools and guidance.",
  },
} satisfies Record<string, PageMeta>;

export type ActId = "begin" | "start" | "solutions" | "approach" | "savanna" | "method" | "risk" | "principles" | "partners" | "answers" | "next";

/** `seam` splits an act's ground: `theme` holds above that fraction of its height. */
export const ACTS: { id: ActId; theme: ThemeName; seam?: { at: number; below: ThemeName } }[] = [
  { id: "begin", theme: "dark" },
  { id: "start", theme: "light" },
  { id: "solutions", theme: "dark" },
  { id: "approach", theme: "light" },
  { id: "savanna", theme: "dark" },
  { id: "method", theme: "dark" },
  { id: "risk", theme: "dark" },
  { id: "principles", theme: "copper" },
  { id: "partners", theme: "copper", seam: { at: 0.55, below: "light" } },
  { id: "answers", theme: "light" },
  { id: "next", theme: "dark" },
];

/** Anchors from the earlier homepage. */
export const LEGACY_ACTS: Record<string, ActId> = { reality: "approach", inside: "solutions", path: "next" };

export interface NavLink {
  label: string;
  /** Homepage section. Members never see these, because the homepage sends them to the dashboard. */
  act?: ActId;
  /** Sections that mark this link as current. */
  covers?: ActId[];
  /** A page, or a "#id" on the current page. */
  to?: string;
}

export const HEADER_LINKS: NavLink[] = [
  { label: "For traders", act: "start", covers: ["start", "solutions"] },
  { label: "Our approach", act: "approach", covers: ["approach", "savanna", "method", "risk", "principles"] },
  { label: "For brokers", to: BROKERS_PATH, covers: ["partners"] },
  { label: "About", to: ABOUT_PATH },
  { label: "Contact", to: "#contact" },
];

export type PrincipleId = "knowledge" | "discipline" | "patience" | "adaptability";

export const PRINCIPLES: { id: PrincipleId; name: string; text: string }[] = [
  { id: "knowledge", name: "Knowledge", text: "Understand what you're doing and why." },
  { id: "discipline", name: "Discipline", text: "Follow your process, not your emotions." },
  { id: "patience", name: "Patience", text: "Not every opportunity needs to become a trade." },
  { id: "adaptability", name: "Adaptability", text: "Learn and adjust as conditions change." },
];
export const PRINCIPLES_TITLE = ["Four principles for", "every trader."];

export const PHILOSOPHY = {
  title: ["The market", "is a savanna."],
  lead: "Opportunity and risk exist side by side.",
  body: [
    "The African savanna is vast, competitive and constantly changing. Financial markets are much the same. Awareness, patience and adaptability matter more than impulse.",
    "That's why SavannaFX focuses on equipping traders with knowledge, tools and guidance — not promises of easy money.",
  ],
};

export const WHY = {
  title: ["Not just signals.", "Not just courses."],
  body: [
    "Courses help you learn. Analysis helps you understand the market. Signals help you find potential trade ideas. Risk tools help you prepare, while mentorship helps you improve.",
    "SavannaFX connects these pieces so you don't have to navigate your trading journey alone.",
  ],
  compact:
    "From learning the fundamentals to evaluating your next trade, SavannaFX brings knowledge, market insights, practical tools and human guidance together.",
};

export const KUDU = {
  title: "Why the kudu?",
  lead: "Quiet strength. Sharp awareness.",
  body: "The kudu represents the qualities SavannaFX values: awareness, patience and the ability to adapt. Its strength is a reminder that informed, deliberate action matters more than impulse.",
  alt: "A greater kudu bull with long spiral horns, standing watchful in low light",
};

export const CALCULATOR_COPY = {
  helper:
    "A trading position is the size of a trade. A stop-loss is an instruction intended to close a trade at a specified price; actual execution can differ.",
  note: "This is an estimate based on your inputs. Actual losses can differ because of price changes, execution, fees and slippage.",
  cta: "Try the risk calculator",
};

/** The connective thread between the products. */
export const PATHWAY = [
  { verb: "Learn", text: "Build your trading knowledge through structured courses." },
  { verb: "Understand", text: "Follow market analysis to make sense of price movements." },
  { verb: "Explore", text: "Discover potential trade ideas through trading signals." },
  { verb: "Prepare", text: "Use practical tools to understand and plan your trading risk." },
  { verb: "Improve", text: "Develop your trading process through mentorship, events and learning with other traders." },
];

export type StartId = "courses" | "analysis" | "signals" | "mentorship" | "events";
export type OfferingId = StartId | "tools";

export interface Offering {
  id: OfferingId;
  name: string;
  /** The PATHWAY verb this product serves. */
  verb: string;
  headline: string;
  text: string;
  cta: string;
  /** Public page. */
  page: string;
  /** Member page. */
  to: string;
  hero: { title: string; text: string; cta: string };
  /** What the member area provides today. Courses come from the course list. */
  includes: string[];
  /** Pricing model only. Amounts stay inside the member area. */
  pricing: string;
}

export const OFFERINGS: Offering[] = [
  {
    id: "courses",
    name: "Courses",
    verb: "Learn",
    headline: "Learn how trading works.",
    text: "Explore forex fundamentals, market behaviour, trading strategies and risk management, from the basics onwards.",
    cta: "Explore courses",
    page: "/courses",
    to: "/dashboard/course",
    hero: {
      title: "Learn forex, one step at a time.",
      text: "Understand the fundamentals, market behaviour, strategy and risk at a level that fits your experience.",
      cta: "Browse courses",
    },
    includes: [],
    pricing: "Pricing depends on the course. You see it on each course before you enrol.",
  },
  {
    id: "analysis",
    name: "Analysis",
    verb: "Understand",
    headline: "Understand what moves the market.",
    text: "Follow market developments, price movements and the factors that may shape trading opportunities.",
    cta: "View market analysis",
    page: "/analysis",
    to: "/dashboard/trade-analysis",
    hero: {
      title: "Understand what's moving the market.",
      text: "Explore market perspectives and the factors that may influence price movements.",
      cta: "View analysis",
    },
    includes: [
      "Dated analysis for a specific trading pair, often with a risk level.",
      "A summary, where one is provided, that you can read before you buy.",
      "The full write-up, and a chart when one is included, kept in My analyses.",
    ],
    pricing: "Each analysis is purchased separately. The price is shown before you buy.",
  },
  {
    id: "signals",
    name: "Signals",
    verb: "Explore",
    headline: "Find trade ideas worth evaluating.",
    text: "Explore potential trading setups as a starting point for your own analysis and risk assessment.",
    cta: "View signals",
    page: "/signals",
    to: "/dashboard/signals",
    hero: {
      title: "Explore trade ideas.",
      text: "Discover potential setups and assess them against your own understanding and risk limits.",
      cta: "View signals",
    },
    includes: [
      "Entry, stop-loss and take-profit levels for each signal.",
      "The reasoning behind each trade idea.",
      "A history of updates made after a signal is published.",
    ],
    pricing: "Signals need a paid pass. You see the available passes and their prices before you pay.",
  },
  {
    id: "tools",
    name: "Risk tools",
    verb: "Prepare",
    headline: "Know what is at stake.",
    text: "Explore how a potential position size relates to your account balance, planned risk and stop-loss distance.",
    cta: CALCULATOR_COPY.cta,
    page: "/risk-tools",
    to: "/dashboard/lot-size",
    hero: {
      title: "See what is at stake.",
      text: "Use practical calculators and tools to better understand trading exposure.",
      cta: "Explore tools",
    },
    includes: [
      "A position-size calculator for major currency pairs and gold.",
      "Results in standard, mini and micro lots.",
    ],
    pricing: "The position-size calculator is included with your account.",
  },
  {
    id: "mentorship",
    name: "Mentorship",
    verb: "Improve",
    headline: "Improve with expert guidance.",
    text: "Get guidance, feedback and a fresh perspective to help develop your knowledge and trading process.",
    cta: "Explore mentorship",
    page: "/mentorship",
    to: "/dashboard/one-on-one",
    hero: {
      title: "Develop your trading approach.",
      text: "Learn through guidance, feedback and structured conversations that help you build your own process.",
      cta: "Explore mentorship",
    },
    includes: [
      "Private one-on-one sessions over Zoom.",
      "Strategy refinement and reviews of your charts and trading journal.",
      "Trading psychology and a personal trading plan.",
    ],
    pricing: "Mentorship is a paid programme. The fee is shown on the programme page, and you can ask questions before you commit.",
  },
  {
    id: "events",
    name: "Events",
    verb: "Improve",
    headline: "Learn with other traders.",
    text: "Join educational sessions, discussions and trading community experiences that broaden your understanding.",
    cta: "Discover events",
    page: "/events",
    to: "/dashboard/events",
    hero: {
      title: "Learn and connect.",
      text: "Meet other traders through education, discussions and community experiences.",
      cta: "Discover events",
    },
    includes: [
      "Workshops, webinars, seminars and other sessions as they are announced.",
      "In-person, online and hybrid formats.",
      "The date, format and details of each event before you register.",
    ],
    pricing: "Events can be free or paid. Each listing shows its price before you register.",
  },
];

export const offering = (id: OfferingId) => OFFERINGS.find((o) => o.id === id)!;

/** Products in the showcase. Risk tools sit beneath it. */
export const STARTS = OFFERINGS.filter((o): o is Offering & { id: StartId } => o.id !== "tools");

export const DEFAULT_DESTINATION = "/dashboard/course";

export interface Faq {
  q: string;
  a: string;
  /** A phrase in the answer that becomes a link. */
  link?: { text: string; to: string };
}

export const FAQS: Faq[] = [
  {
    q: "What is SavannaFX?",
    a: "SavannaFX is a trader development platform that brings together forex education, market analysis, signals, risk tools, mentorship and learning experiences. It helps you build skills and make more informed trading decisions.",
  },
  {
    q: "Is SavannaFX suitable if I've never traded?",
    a: "Yes. You can start by learning what forex is, how it works and what the risks are. You don't have to start by placing a trade.",
  },
  {
    q: "What does SavannaFX offer experienced traders?",
    a: "Market analysis, potential trade ideas, tools for understanding risk, mentorship and community learning. These offerings are designed to support your own trading approach rather than replace your judgement.",
  },
  {
    q: "What is a trading signal?",
    a: "A signal highlights a potential trading setup based on a particular analysis or strategy. It is not a guarantee that the market will move in the expected direction.",
  },
  {
    q: "Is SavannaFX free?",
    a: "Pricing depends on the course, service or event you choose. Check the details of each offering before registering or paying.",
  },
  {
    q: "Can SavannaFX guarantee trading profits?",
    a: "No. Trading involves risk, including loss of capital. No course, signal, strategy, mentor or automated tool can guarantee a profitable outcome.",
  },
  {
    q: "How do I get started?",
    a: "Choose the offering that matches your needs and level of experience. You can explore courses, analysis, signals, tools, mentorship or events.",
    link: { text: "Choose the offering", to: "#solutions" },
  },
  {
    q: "Can my brokerage work with SavannaFX?",
    a: "We welcome conversations with brokers interested in reaching and supporting traders in Tanzania and East Africa. Visit our broker partnerships page to explore a collaboration.",
    link: { text: "broker partnerships page", to: BROKERS_PATH },
  },
];

/** Fill in real listing URLs to show store links. Empty values render nothing. */
export const STORE_LINKS: { label: string; href: string }[] = [
  { label: "Download on the App Store", href: "" },
  { label: "Get it on Google Play", href: "" },
];

/** Verified social profiles for the footer. */
export const SOCIAL_LINKS: { label: string; href: string }[] = [];
