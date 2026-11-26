export function money(value: unknown, digits = 0): string {
  const n = Number(value);
  if (value === null || value === undefined || value === "" || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function num(value: unknown): string {
  const n = Number(value);
  return Number.isNaN(n) ? "—" : n.toLocaleString("en-US");
}

/** Dates from the backend are ISO strings, or already-formatted strings on some routes. */
export function dateTime(value: unknown): string {
  if (!value) return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dateOnly(value: unknown): string {
  if (!value) return "—";
  const s = String(value);
  // Plain YYYY-MM-DD: render without timezone shifting.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.slice(0, 10));
  if (m && s.length <= 10) return `${m[2]}/${m[3]}/${m[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("en-US", { timeZone: "UTC" });
}

/** snake_case → "Snake case" */
export function humanize(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const s = String(value).replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function pctChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}
