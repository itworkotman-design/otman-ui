"use client";

import { WEEKDAY_LABELS, buildCalendarDays, getWeekendDay, isCalendarDayDisabled, toIsoDate, type CalendarLocale } from "./calendar";

// One month of days (Monday-first, 6 weeks): today ringed, the selected day (or a range's two ends) filled, the days
// between a range's ends tinted, Saturdays orange and Sundays red, days outside min/max or on `disabledWeekdays` struck
// through.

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
          const disabled = isCalendarDayDisabled(day.iso, { min, max, disabledWeekdays, isDateBlocked });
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
              className={`h-10 rounded-md text-sm transition ${
                selected
                  ? "bg-logoblue font-bold text-white"
                  : between && !disabled
                    ? "bg-logoblue/10 text-logoblue"
                    : disabled
                    ? `cursor-not-allowed line-through ${weekendClass || "text-black/20"}`
                    : day.inCurrentMonth
                      ? `text-textcolor hover:bg-black/5 ${weekendClass}`
                      : `hover:bg-black/5 ${weekendClass || "text-black/20"}`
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
