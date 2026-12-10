"use client";

import { WEEKDAY_LABELS, buildCalendarDays, getWeekendDay, isCalendarDayDisabled, toIsoDate, type CalendarLocale } from "./calendar";

const HOLIDAY_TITLE: Record<CalendarLocale, string> = { en: "Public holiday", nb: "Rød dag" };

// One month of days (Monday-first, 6 weeks): today ringed, the selected day (or a range's two ends) filled, the days
// between a range's ends tinted, Saturdays orange and Sundays red. Days that can't be picked (outside min/max, on
// `disabledWeekdays`, blocked) are greyed out, not struck through; public holidays are red on a red background. Days that
// can't be picked have no hover and no hand cursor.

const WEEKEND_TEXT_CLASS = {
  saturday: { enabled: "text-orange-600", disabled: "text-orange-300" },
  sunday: { enabled: "text-red-600", disabled: "text-red-300" },
} as const;

export function CalendarDayGrid({
  month,
  value,
  onSelect,
  min,
  max,
  disabledWeekdays,
  isDateBlocked,
  isHoliday,
  locale,
  rangeFrom,
  rangeTo,
}: {
  /** Any date in the month shown. */
  month: Date;
  /** "YYYY-MM-DD" or "". */
  value: string;
  onSelect: (iso: string) => void;
  min?: string;
  max?: string;
  disabledWeekdays?: number[];
  isDateBlocked?: (iso: string) => boolean;
  isHoliday?: (iso: string) => boolean;
  locale: CalendarLocale;
  /** A range's ends ("YYYY-MM-DD" or ""): both filled, the days between tinted. */
  rangeFrom?: string;
  rangeTo?: string;
}) {
  const today = toIsoDate(new Date());

  return (
    <>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-textColorThird">
        {WEEKDAY_LABELS[locale].map((label, index) => (
          <div key={label} className={`py-1 ${index === 5 ? WEEKEND_TEXT_CLASS.saturday.enabled : index === 6 ? WEEKEND_TEXT_CLASS.sunday.enabled : ""}`}>
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {buildCalendarDays(month).map((day) => {
          const disabled = isCalendarDayDisabled(day.iso, { min, max, disabledWeekdays, isDateBlocked, isHoliday });
          const holiday = !!isHoliday?.(day.iso);
          const selected = day.iso === value || (!!rangeFrom && day.iso === rangeFrom) || (!!rangeTo && day.iso === rangeTo);
          const between = !!rangeFrom && !!rangeTo && day.iso > rangeFrom && day.iso < rangeTo;
          const weekend = getWeekendDay(day.iso);
          const dimmed = disabled || !day.inCurrentMonth;
          const weekendClass = weekend ? WEEKEND_TEXT_CLASS[weekend][dimmed ? "disabled" : "enabled"] : "";

          return (
            <button
              key={day.iso}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(day.iso)}
              title={holiday ? HOLIDAY_TITLE[locale] : undefined}
              className={`h-10 rounded-md text-sm ${
                selected
                  ? "bg-logoblue font-bold text-white"
                  : holiday
                    ? "cursor-default! bg-red-50 text-red-300"
                    : between && !disabled
                      ? "bg-logoblue/10 text-logoblue"
                      : disabled
                        ? "cursor-default! text-neutral-200"
                        : day.inCurrentMonth
                          ? `hover:bg-black/5 ${weekendClass || "text-textcolor"}`
                          : `hover:bg-black/5 ${weekendClass || "text-neutral-300"}`
              } ${day.iso === today && !selected ? "ring-1 ring-logoblue" : ""}`}
            >
              {day.dayOfMonth}
            </button>
          );
        })}
      </div>
    </>
  );
}
