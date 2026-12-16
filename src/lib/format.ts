export function formatHour(hour: number): string {
  const h = ((hour + 11) % 12) + 1;
  const suffix = hour >= 12 && hour < 24 ? "PM" : "AM";
  return `${h}:00 ${suffix}`;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateLong(key: string): string {
  return fromDateKey(key).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function nextDays(count: number): string[] {
  const out: string[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    out.push(toDateKey(d));
  }
  return out;
}

export function currency(value: number): string {
  return value.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
}

/** Hides dollar amounts but keeps the sign: "$80 per Hour" → "$ per Hour". */
export function hideAmounts(text: string): string {
  return text.replace(/\$\s*\d[\d,]*(\.\d+)?/g, "$$");
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** Short, human-friendly reference for a lesson request (e.g. LSN-50DD4591). */
export function lessonRef(id: string): string {
  return `LSN-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}
