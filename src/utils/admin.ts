import type { Tone } from "@/components/dashboard/ui";

export interface Option {
  value: string;
  label: string;
}

const statuses: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "gain" },
  approved: { label: "Approved", tone: "gain" },
  cancelled: { label: "Cancelled", tone: "loss" },
  closed: { label: "Closed", tone: "neutral" },
  attended: { label: "Attended", tone: "gain" },
  confirmed: { label: "Confirmed", tone: "gain" },
  no_show: { label: "No show", tone: "warning" },
  completed: { label: "Completed", tone: "gain" },
  draft: { label: "Draft", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  failed: { label: "Failed", tone: "loss" },
  in_progress: { label: "In progress", tone: "info" },
  inactive: { label: "Inactive", tone: "neutral" },
  pending: { label: "Pending", tone: "warning" },
  published: { label: "Published", tone: "gain" },
  refunded: { label: "Refunded", tone: "info" },
  rejected: { label: "Rejected", tone: "loss" },
  resolved: { label: "Resolved", tone: "gain" },
  reviewing: { label: "Reviewing", tone: "info" },
  voided: { label: "Voided", tone: "neutral" },
};

/** "in_progress" becomes "In progress". */
export function humanize(value: string | null | undefined) {
  const text = (value ?? "").replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function statusMeta(status: string) {
  return statuses[status] ?? { label: humanize(status) || "Unknown", tone: "neutral" as Tone };
}

export const toOptions = (values: readonly string[]): Option[] =>
  values.map((value) => ({ value, label: statuses[value]?.label ?? humanize(value) }));

export const withAll = (options: Option[], label = "All"): Option[] => [{ value: "all", label }, ...options];

export const formatUsd = (value: number) =>
  `$${Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatAmount = (value: number | string, currency = "TZS") =>
  `${Number(value).toLocaleString("en-US")} ${currency}`;

export const shortId = (id: string) => `${id.substring(0, 8)}…`;

/** Only web links are safe to open from user-submitted text. */
export const safeUrl = (url: string | null | undefined) => (url && /^https?:\/\//i.test(url.trim()) ? url.trim() : null);

export const planName = (type: string) => (type === "per_pip" ? "Per pip" : humanize(type));

const segment = (id: string) => encodeURIComponent(id);

export const adminLinks = {
  analysis: (id: string) => `/admin/trade-analyses/${segment(id)}`,
  signal: (id: string) => `/admin/signals/${segment(id)}`,
  event: (id: string) => `/admin/events/${segment(id)}`,
  enquiry: (id: string) => `/admin/enquiries?id=${segment(id)}`,
  payment: (id: string) => `/admin/signals?tab=subscriptions&payment=${segment(id)}`,
  user: (id: string) => `/admin/users?id=${segment(id)}`,
  purchases: (id: string) => `/admin/purchases?q=${segment(id)}`,
  access: (id: string) => `/admin/signals?tab=subscriptions&member=${segment(id)}`,
  collaboration: (id: string) => `/admin/collaborations?id=${segment(id)}`,
  sentiment: (pair: string) => `/admin/sentiment?pair=${segment(pair)}`,
  activity: (userId?: string) => (userId ? `/admin/activity?user=${segment(userId)}` : "/admin/activity"),
};

export const personName = (person: { full_name?: string | null; email?: string | null; phone_number?: string | null } | null | undefined, id: string) =>
  person?.full_name || person?.email || person?.phone_number || shortId(id);
