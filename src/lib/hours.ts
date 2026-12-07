/** Helpers for the editable opening hours (Admin → Contact & Hours). */
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface DayHours {
  day: number;
  closed: boolean;
  open: number;
  close: number;
}

/** 10 → "10 AM", 23 → "11 PM", 24 → "Midnight" */
export function hourLabel(h: number): string {
  if (h === 0 || h === 24) return "Midnight";
  if (h === 12) return "Noon";
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

export function rangeLabel(d: DayHours): string {
  return d.closed ? "Closed" : `${hourLabel(d.open)} – ${hourLabel(d.close)}`;
}

/** Groups consecutive days with identical hours, Monday first: "Mon – Fri", "10 AM – 11 PM". */
export function groupHours(days: DayHours[]): { label: string; hours: string }[] {
  const order = [1, 2, 3, 4, 5, 6, 0].map((d) => days.find((x) => x.day === d)).filter(Boolean) as DayHours[];
  const out: { label: string; hours: string; from: number; to: number }[] = [];
  for (const d of order) {
    const hours = rangeLabel(d);
    const last = out[out.length - 1];
    if (last && last.hours === hours) last.to = d.day;
    else out.push({ label: "", hours, from: d.day, to: d.day });
  }
  return out.map((g) => ({ label: g.from === g.to ? DAY_SHORT[g.from] : `${DAY_SHORT[g.from]} – ${DAY_SHORT[g.to]}`, hours: g.hours }));
}
