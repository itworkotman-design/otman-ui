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
export function pickerStartMonth(value: string, openMonth?: string | null, min?: string, max?: string): Date {
  const chosen = parseIsoDate(value);
  if (chosen) return startOfMonth(chosen);
  const date = openMonth && /^\d{4}-\d{2}$/.test(openMonth) ? parseIsoDate(`${openMonth}-01`) : null;
  let month = date ?? startOfMonth(new Date());
  // With nothing picked, never open on a month where nothing can be picked.
  const first = parseIsoDate(min ?? "");
  const last = parseIsoDate(max ?? "");
  if (first && month < startOfMonth(first)) month = startOfMonth(first);
  if (last && month > startOfMonth(last)) month = startOfMonth(last);
  return month;
}

/** Whether the month before `month` has any day on or after `min`. */
export function canShowPreviousMonth(month: Date, min?: string): boolean {
  return !min || toIsoDate(month).slice(0, 7) > min.slice(0, 7);
}

/** Whether the month after `month` (the last one shown) has any day on or before `max`. */
export function canShowNextMonth(month: Date, max?: string): boolean {
  return !max || toIsoDate(month).slice(0, 7) < max.slice(0, 7);
}

export function addDaysIso(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  return date ? toIsoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)) : iso;
}

// Weeks: Monday–Sunday, numbered the ISO 8601 way. A week is identified by its Monday ("YYYY-MM-DD").

/** The Monday of the (Monday–Sunday) week a day is in. */
export function weekStartIso(iso: string): string {
  const date = parseIsoDate(iso);
  return date ? addDaysIso(iso, -((date.getDay() + 6) % 7)) : iso;
}

/** ISO 8601 week number and its year (week 1 holds the year's first Thursday): "2026-10-20" → { year: 2026, week: 43 }. */
export function isoWeek(iso: string): { year: number; week: number } {
  const date = parseIsoDate(iso);
  if (!date) return { year: 0, week: 0 };
  const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 3 - ((date.getDay() + 6) % 7));
  // The week belongs to its Thursday's year; its number follows from that Thursday's day of the year.
  const dayOfYear = Math.round((thursday.getTime() - new Date(thursday.getFullYear(), 0, 1).getTime()) / 86_400_000);
  return { year: thursday.getFullYear(), week: Math.floor(dayOfYear / 7) + 1 };
}

/** The Monday of ISO week `week` of `year` ("YYYY-MM-DD"), or null when the year has no such week. */
export function mondayOfIsoWeek(year: number, week: number): string | null {
  if (!Number.isInteger(week) || week < 1) return null;
  const monday = addDaysIso(weekStartIso(`${year}-01-04`), (week - 1) * 7);
  return isoWeek(monday).year === year ? monday : null;
}

/**
 * A typed week → its Monday: "43" (the week nearest `near`, so week 1 typed in late December is next year's), "43/2026",
 * "43 2026" or "2026-W43". Null when unreadable.
 */
export function weekFromText(text: string, near: Date): string | null {
  const t = text.trim().toUpperCase().replace(/^W(EEK)?\s*/, "");
  const weekYear = /^(\d{1,2})\s*[/ .-]\s*(\d{4})$/.exec(t);
  if (weekYear) return mondayOfIsoWeek(Number(weekYear[2]), Number(weekYear[1]));
  const yearWeek = /^(\d{4})-?W(\d{1,2})$/.exec(t);
  if (yearWeek) return mondayOfIsoWeek(Number(yearWeek[1]), Number(yearWeek[2]));
  if (!/^\d{1,2}$/.test(t)) return null;
  const week = Number(t);
  const ref = near.getTime();
  const candidates = [near.getFullYear() - 1, near.getFullYear(), near.getFullYear() + 1]
    .map((y) => mondayOfIsoWeek(y, week))
    .filter((m): m is string => m !== null);
  candidates.sort((a, b) => Math.abs(parseIsoDate(a)!.getTime() - ref) - Math.abs(parseIsoDate(b)!.getTime() - ref));
  return candidates[0] ?? null;
}

// Months: identified by "YYYY-MM".

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isMonthKey(value: unknown): value is string {
  return typeof value === "string" && MONTH_KEY.test(value);
}

/** Today's month, "YYYY-MM" (local time). */
export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12" + 1 → "2027-01". */
export function addMonthKey(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  return currentMonthKey(new Date(y, m - 1 + delta, 1));
}

const SHORT_MONTHS: Record<CalendarLocale, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  nb: ["Jan", "Feb", "Mar", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Des"],
};

/** The 12 short month names. */
export function shortMonthNames(locale: CalendarLocale): string[] {
  return SHORT_MONTHS[locale];
}

/** "2026-10" → "Oct" (or "Oct 2026" with the year). */
export function monthKeyLabel(key: string, locale: CalendarLocale = "en", withYear = false): string {
  const [y, m] = key.split("-").map(Number);
  return withYear ? `${SHORT_MONTHS[locale][m - 1]} ${y}` : SHORT_MONTHS[locale][m - 1];
}
