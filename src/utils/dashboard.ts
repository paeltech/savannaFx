import { format, isValid, parseISO } from "date-fns";

/** Link to the enquiry form with the subject filled in. */
export function enquiryHref(subject: string, type?: string) {
  const params = new URLSearchParams({ subject });
  if (type) params.set("type", type);
  return `/dashboard/enquiry?${params.toString()}`;
}

/** Formats a date or timestamp. Date-only values stay on their calendar day. */
export function formatDate(value: string | null | undefined, pattern = "d MMM yyyy") {
  if (!value) return "";
  const date = parseISO(value);
  return isValid(date) ? format(date, pattern) : "";
}

/** "EURUSD" becomes "EUR/USD". Other symbols pass through. */
export function formatPair(pair: string) {
  return /^[A-Z]{6}$/.test(pair) ? `${pair.slice(0, 3)}/${pair.slice(3)}` : pair;
}

/**
 * Shows a price with the precision its instrument normally uses,
 * keeping any extra decimals that were entered.
 */
export function formatPrice(value: number) {
  const price = Number(value);
  if (!Number.isFinite(price)) return "—";
  const minimum = price >= 1000 ? 2 : price >= 20 ? 3 : 5;
  const [whole, decimals = ""] = price.toFixed(5).split(".");
  return `${whole}.${decimals.replace(/0+$/, "").padEnd(minimum, "0")}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
