import {
  Activity,
  BarChart3,
  Calculator,
  CalendarDays,
  GraduationCap,
  Handshake,
  Landmark,
  LayoutGrid,
  Lightbulb,
  LineChart,
  MessageSquare,
  ShoppingCart,
  Signal,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  to: string;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

const overview: NavItem = { label: "Overview", shortLabel: "Home", icon: LayoutGrid, to: "/dashboard" };
const signals: NavItem = { label: "Signals", icon: Signal, to: "/dashboard/signals" };
const analysis: NavItem = { label: "Trade analysis", shortLabel: "Analysis", icon: LineChart, to: "/dashboard/trade-analysis" };
const course: NavItem = { label: "Courses", icon: GraduationCap, to: "/dashboard/course" };

export const memberNav: NavGroup[] = [
  { items: [overview] },
  {
    label: "Markets",
    items: [signals, analysis, { label: "Sentiment", icon: BarChart3, to: "/dashboard/sentiment" }],
  },
  {
    label: "Learn",
    items: [course, { label: "One-on-one mentorship", icon: UserRound, to: "/dashboard/one-on-one" }],
  },
  {
    label: "Tools",
    items: [
      { label: "Lot size calculator", icon: Calculator, to: "/dashboard/lot-size" },
      { label: "Trade With Savanna", icon: Landmark, to: "/dashboard/trade-with-savanna" },
    ],
  },
  {
    label: "Community",
    items: [
      { label: "Events", icon: CalendarDays, to: "/dashboard/events" },
      { label: "Collaborations", icon: Handshake, to: "/dashboard/collaborations" },
      { label: "Support", icon: MessageSquare, to: "/dashboard/enquiry" },
    ],
  },
];

export const memberBottomNav = [overview, signals, analysis, course];

const adminOverview: NavItem = { label: "Overview", shortLabel: "Home", icon: LayoutGrid, to: "/admin" };
const adminSignals: NavItem = { label: "Signals", icon: Signal, to: "/admin/signals" };
const adminEnquiries: NavItem = { label: "Enquiries", icon: MessageSquare, to: "/admin/enquiries" };
const adminUsers: NavItem = { label: "Users", icon: UsersRound, to: "/admin/users" };

export const adminNav: NavGroup[] = [
  { items: [adminOverview] },
  {
    label: "Markets",
    items: [
      adminSignals,
      { label: "Trade analyses", icon: LineChart, to: "/admin/trade-analyses" },
      { label: "Sentiment", icon: BarChart3, to: "/admin/sentiment" },
    ],
  },
  {
    label: "Members",
    items: [adminUsers, { label: "Activity", icon: Activity, to: "/admin/activity" }, adminEnquiries, { label: "Purchases", icon: ShoppingCart, to: "/admin/purchases" }],
  },
  {
    label: "Community",
    items: [
      { label: "Events", icon: CalendarDays, to: "/admin/events" },
      { label: "Collaborations", icon: Handshake, to: "/admin/collaborations" },
      { label: "Tips & quotes", icon: Lightbulb, to: "/admin/tips" },
    ],
  },
];

export const adminBottomNav = [adminOverview, adminSignals, adminEnquiries, adminUsers];

const accountPages: Record<string, string> = {
  "/dashboard/tips": "Tips & quotes",
  "/dashboard/notifications": "Notifications",
  "/dashboard/notification-preferences": "Preferences",
  "/dashboard/delete-account": "Delete account",
};

export function isActivePath(pathname: string, to: string) {
  if (pathname === to) return true;
  return to !== "/dashboard" && to !== "/admin" && pathname.startsWith(`${to}/`);
}

export function findNavLocation(groups: NavGroup[], pathname: string) {
  for (const group of groups) {
    const item = group.items.find((candidate) => isActivePath(pathname, candidate.to));
    if (item) return { group: group.label, label: item.label, to: item.to };
  }
  if (pathname === "/debug-admin") return { group: "Admin", label: "Diagnostics", to: pathname };
  return accountPages[pathname] ? { group: pathname === "/dashboard/tips" ? "Learn" : "Account", label: accountPages[pathname], to: pathname } : null;
}
