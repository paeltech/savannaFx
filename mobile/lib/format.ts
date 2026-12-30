/** Date-only strings are read as local dates so they don't shift a day. */
export function parseDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
}

export function timeAgo(value: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - parseDate(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Building a date formatter is costly, especially on Hermes, so each shape is built once. */
function formatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(options);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', options);
    formatters.set(key, f);
  }
  return f;
}

function format(value: string, f: Intl.DateTimeFormat): string {
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? 'Invalid Date' : f.format(date);
}

const DATE: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
const DATE_TIME: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
const TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };

export function formatDate(value: string | null | undefined, options: Intl.DateTimeFormatOptions = DATE): string {
  if (!value) return 'Date to be announced';
  return format(value, formatter(options));
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return 'Date to be announced';
  return format(value, formatter(DATE_TIME));
}

export function formatTime(value: string): string {
  return format(value, formatter(TIME));
}

export function daysAgo(value: string): number {
  const d = parseDate(value);
  const now = new Date();
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
}

export function capitalize(value: string | null | undefined): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}

/** Turns `snake_case` and `camelCase` keys into sentence case, keeping acronyms. */
export function humanize(key: string): string {
  const words = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase()));
  return capitalize(words.join(' '));
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function price(value: number | string | null | undefined): string {
  return value == null || value === '' ? '—' : String(value);
}
