export type Course = {
  id: string;
  title: string;
  author: string;
  description: string;
  level: "Beginner" | "Advanced";
  category: string;
  lessonsCount: number;
  /** Matches the hours shown in the mobile app. */
  durationHours: number;
  price: number; // 0 = free
  premium?: boolean;
};

export const courses: Course[] = [
  {
    id: "beginner-masterclass",
    title: "Comprehensive Beginner",
    author: "SavannaFX",
    description:
      "A structured introduction to trading. Learn how the market works and the fundamentals you need to start building your own process.",
    level: "Beginner",
    category: "Beginner",
    lessonsCount: 11,
    durationHours: 3,
    price: 0,
    premium: false,
  },
  {
    id: "goat-strategy",
    title: "The GOAT Strategy",
    author: "SavannaFX",
    description:
      "An advanced approach built on confluence, for traders who want to be selective and act only when several conditions agree.",
    level: "Advanced",
    category: "Advanced",
    lessonsCount: 20,
    durationHours: 4,
    price: 199,
    premium: true,
  },
];

export const courseDuration = (course: Course) =>
  `${course.durationHours} ${course.durationHours === 1 ? "hour" : "hours"}`;
