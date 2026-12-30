import type { ThemeName } from "@shared/constants/colors";

export const CTA_LABEL = "Start learning";
export const CONTACT_EMAIL = "info@savannafx.co";

/** Topics the dashboard enquiry form accepts in `?type=`. */
export type EnquiryType = "course" | "signals" | "mentorship";

export function enquiryPath(subject: string, type?: EnquiryType) {
  const path = `/dashboard/enquiry?subject=${encodeURIComponent(subject)}`;
  return type ? `${path}&type=${type}` : path;
}

export const ENQUIRY_PATH = enquiryPath("Question before joining SavannaFX");

export type ActId = "begin" | "reality" | "method" | "principles" | "risk" | "inside" | "answers" | "path";

export interface Act {
  id: ActId;
  label: string;
  theme: ThemeName;
}

export const ACTS: Act[] = [
  { id: "begin", label: "Begin", theme: "dark" },
  { id: "reality", label: "Reality", theme: "light" },
  { id: "method", label: "Method", theme: "dark" },
  { id: "principles", label: "Principles", theme: "copper" },
  { id: "risk", label: "Risk", theme: "dark" },
  { id: "inside", label: "Inside", theme: "dark" },
  { id: "answers", label: "Answers", theme: "light" },
  { id: "path", label: "Your path", theme: "dark" },
];

export const HEADER_LINKS: { id: ActId; label: string }[] = [
  { id: "method", label: "Method" },
  { id: "principles", label: "Principles" },
  { id: "inside", label: "Inside" },
];

export type PrincipleId = "discipline" | "adaptability" | "patience" | "awareness";

export const PRINCIPLES: { id: PrincipleId; name: string; text: string; path: string }[] = [
  {
    id: "discipline",
    name: "Discipline",
    text: "Develop a repeatable process.",
    path: "Your path puts a repeatable process first.",
  },
  {
    id: "adaptability",
    name: "Adaptability",
    text: "Respond to changing conditions.",
    path: "Your path puts responding to changing conditions first.",
  },
  {
    id: "patience",
    name: "Patience",
    text: "Wait for the right moment.",
    path: "Your path puts waiting for the right moment first.",
  },
  {
    id: "awareness",
    name: "Awareness",
    text: "Understand context and risk.",
    path: "Your path puts understanding context and risk first.",
  },
];

export const KUDU_TRAITS = [
  { name: "Vigilance", nature: "Large ears help the greater kudu detect predators.", lesson: "Read the environment." },
  {
    name: "Restraint",
    nature: "When alarmed, a kudu may freeze and rely on camouflage.",
    lesson: "Stay patient under pressure.",
  },
  {
    name: "Adaptability",
    nature: "In dry seasons, kudus eat moisture-rich fruit.",
    lesson: "Adapt to changing conditions.",
  },
];

export type StartId = "courses" | "analysis" | "signals" | "mentorship" | "events";

export interface Start {
  id: StartId;
  name: string;
  text: string;
  access: string;
  to: string;
  enquiry?: { subject: string; type: EnquiryType };
}

export const STARTS: Start[] = [
  {
    id: "courses",
    name: "Courses",
    text: "Structured lessons, from the basics of forex to a complete strategy.",
    access: "Beginner and advanced courses",
    to: "/dashboard/course",
    enquiry: { subject: "Question about SavannaFX courses", type: "course" },
  },
  {
    id: "analysis",
    name: "Analysis",
    text: "Technical and fundamental reads on a currency pair for a given day.",
    access: "Purchased per analysis",
    to: "/dashboard/trade-analysis",
  },
  {
    id: "signals",
    name: "Signals",
    text: "Trade ideas with an entry, a stop loss and targets, to study alongside your own plan.",
    access: "Paid access",
    to: "/dashboard/signals",
    enquiry: { subject: "Question about SavannaFX signals", type: "signals" },
  },
  {
    id: "mentorship",
    name: "Mentorship",
    text: "One-on-one coaching and chart reviews built around your trading.",
    access: "Paid programme",
    to: "/dashboard/one-on-one",
    enquiry: { subject: "Question about SavannaFX mentorship", type: "mentorship" },
  },
  {
    id: "events",
    name: "Events",
    text: "Workshops, webinars and gatherings where traders learn together.",
    access: "In person, online or both",
    to: "/dashboard/events",
  },
];

export const DEFAULT_START: StartId = "courses";

export const FAQS = [
  {
    q: "What is SavannaFX?",
    a: "Trading education for people who want to understand the forex market and make informed, disciplined decisions. We are based in Dar es Salaam, Tanzania.",
  },
  {
    q: "Is this for beginners?",
    a: "Yes. You can start with the fundamentals and move at your own pace. More experienced traders use the analysis, mentorship and advanced course.",
  },
  {
    q: "Do I have to pay?",
    a: "Creating an account is free. Some content, including signals, trade analysis and mentorship, is paid. You see the price inside your account before you buy.",
  },
  {
    q: "Can you guarantee results?",
    a: "No. Trading carries a substantial risk of loss, and past performance does not predict future results. Everything here is education, not financial advice.",
  },
  {
    q: "What happens after I sign up?",
    a: "We email you a link to confirm your address. Open it in the same browser and your account starts on the place you chose.",
  },
];

/** Fill in real listing URLs to show store links. Empty values render nothing. */
export const STORE_LINKS: { label: string; href: string }[] = [
  { label: "Download on the App Store", href: "" },
  { label: "Get it on Google Play", href: "" },
];
