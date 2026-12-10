// Month-grid helpers for the date picker. Dates are "YYYY-MM-DD" strings; the Date objects here are local-time calendar
// days, never instants.

export type CalendarDay = { iso: string; dayOfMonth: number; inCurrentMonth: boolean };
export type CalendarLocale = "en" | "nb";

export const WEEKDAY_LABELS: Record<CalendarLocale, string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  nb: ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"],
};

/** "2026-10-31" → that local day, or null when it isn't a real date. */
export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, monthIndex, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, monthIndex, day);
  if (date.getFullYear() !== year || date.getMonth() !== monthIndex || date.getDate() !== day) return null;
  return date;
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, count: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + count, 1);
}

/** 6 Monday-first weeks covering `month`, padded with the neighbouring months. */
export function buildCalendarDays(month: Date): CalendarDay[] {
  const first = startOfMonth(month);
  const firstWeekday = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(first.getFullYear(), first.getMonth(), 1 - firstWeekday + i);
    return { iso: toIsoDate(d), dayOfMonth: d.getDate(), inCurrentMonth: d.getMonth() === month.getMonth() };
  });
}

export function getMonthLabel(month: Date, locale: CalendarLocale): string {
  return month.toLocaleDateString(locale === "nb" ? "nb-NO" : "en-GB", { month: "long", year: "numeric" });
}

/** The rules for which days can't be picked. */
export type DayRules = {
  min?: string;
  max?: string;
  /** Date.getDay() numbering (0 = Sunday). */
  disabledWeekdays?: number[];
  /** Any other day that can't be picked (shown greyed out). */
  isDateBlocked?: (iso: string) => boolean;
  /** Public holidays ("red days"): can't be picked, shown red on a red background. */
  isHoliday?: (iso: string) => boolean;
};

/** Before `min`, after `max`, on one of `disabledWeekdays` (Date.getDay() numbering, 0 = Sunday), blocked or a holiday. */
export function isCalendarDayDisabled(iso: string, { min, max, disabledWeekdays, isDateBlocked, isHoliday }: DayRules): boolean {
  if (min && iso < min) return true;
  if (max && iso > max) return true;
  if (isDateBlocked?.(iso) || isHoliday?.(iso)) return true;
  if (disabledWeekdays?.length) {
    const date = parseIsoDate(iso);
    if (date && disabledWeekdays.includes(date.getDay())) return true;
  }
  return false;
}

export function getWeekendDay(iso: string): "saturday" | "sunday" | null {
  const day = parseIsoDate(iso)?.getDay();
  return day === 6 ? "saturday" : day === 0 ? "sunday" : null;
}

/** The month a picker opens on: the chosen date's, else `openMonth` ("YYYY-MM"), else today's. */
export function pickerStartMonth(value: string, openMonth?: string | null): Date {
  const chosen = parseIsoDate(value);
  if (chosen) return startOfMonth(chosen);
  const date = openMonth && /^\d{4}-\d{2}$/.test(openMonth) ? parseIsoDate(`${openMonth}-01`) : null;
  return date ?? startOfMonth(new Date());
}
