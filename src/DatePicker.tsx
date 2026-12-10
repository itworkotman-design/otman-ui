"use client";

import { useState } from "react";
import { CalendarDayGrid } from "./CalendarDayGrid";
import { addMonths, canShowNextMonth, canShowPreviousMonth, getMonthLabel, isCalendarDayDisabled, pickerStartMonth, toIsoDate, type CalendarLocale } from "./calendar";
import { FormValue, NAV_BUTTON, POPOVER, TEXT, TRIGGER, TRIGGER_LOOK, formatDisplayDate, useAnchoredPopover } from "./shared";

export type DatePickerProps = {
  /** Put on the trigger button, so scroll/focus-to-field works. */
  id?: string;
  /** "YYYY-MM-DD" or "". */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  /** Date.getDay() numbering (0 = Sunday). */
  disabledWeekdays?: number[];
  locale?: CalendarLocale;
  placeholder?: string;
  /** The month to open on while empty ("YYYY-MM"); else today's. */
  openMonth?: string | null;
  /** Shows "Clear" in the calendar, for dates that may be empty. */
  clearable?: boolean;
  /** Any other day that can't be picked (shown greyed out). */
  isDateBlocked?: (iso: string) => boolean;
  /** Public holidays ("red days"): can't be picked, shown red on a red background. */
  isHoliday?: (iso: string) => boolean;
  disabled?: boolean;
  /** Extra classes for the trigger button. */
  className?: string;
  /** Replaces the trigger's default look (border, shape, padding, text size), to match the inputs around it. */
  fieldClassName?: string;
  /** Fill the width of its column (e.g. in a grid of fields) instead of sitting inline. */
  wide?: boolean;
  "aria-label"?: string;
  title?: string;
};

const POPOVER_WIDTH = 320;
const POPOVER_HEIGHT = 420;

/**
 * The Otman date picker: a button showing the date and a calendar popover; a replacement for <input type="date">.
 * For a start and an end date, use DateRangePicker: one field, not two.
 */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabledWeekdays,
  locale = "en",
  placeholder,
  clearable,
  openMonth,
  isDateBlocked,
  isHoliday,
  disabled,
  className = "",
  fieldClassName,
  wide,
  "aria-label": ariaLabel,
  title,
}: DatePickerProps) {
  const t = TEXT[locale];
  const { open, setOpen, pos, place, anchorRef: buttonRef, popoverRef } = useAnchoredPopover();
  const [visibleMonth, setVisibleMonth] = useState(() => pickerStartMonth(value, openMonth, min, max));

  const toggleOpen = () => {
    if (!open) {
      setVisibleMonth(pickerStartMonth(value, openMonth, min, max));
      place(POPOVER_WIDTH, POPOVER_HEIGHT);
    }
    setOpen((current) => !current);
  };

  const today = toIsoDate(new Date());
  const todayAllowed = !isCalendarDayDisabled(today, { min, max, disabledWeekdays, isDateBlocked, isHoliday });

  const select = (iso: string) => {
    onChange(iso);
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <span className={wide ? "relative block" : "relative inline-block"}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        onClick={toggleOpen}
        aria-label={ariaLabel ? `${ariaLabel}: ${value ? formatDisplayDate(value, locale) : t.empty}` : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={title}
        disabled={disabled}
        className={`${TRIGGER} ${fieldClassName ?? TRIGGER_LOOK} ${wide ? "min-w-0" : "min-w-36"} ${className}`}
      >
        <span className={`whitespace-nowrap tabular-nums ${value ? "text-textcolor" : "text-black/35"}`}>
          {value ? formatDisplayDate(value, locale) : (placeholder ?? t.empty)}
        </span>
        <span className="text-xs text-textColorThird">{open ? t.close : t.select}</span>
      </button>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={ariaLabel ?? t.empty}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: POPOVER_WIDTH, maxWidth: "calc(100vw - 16px)" }}
          className={POPOVER}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, -1))} disabled={!canShowPreviousMonth(visibleMonth, min)} className={NAV_BUTTON}>
              {t.previous}
            </button>
            <div className="text-center text-sm font-semibold capitalize text-logoblue">{getMonthLabel(visibleMonth, locale)}</div>
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, 1))} disabled={!canShowNextMonth(visibleMonth, max)} className={NAV_BUTTON}>
              {t.next}
            </button>
          </div>

          <CalendarDayGrid month={visibleMonth} value={value} onSelect={select} min={min} max={max} disabledWeekdays={disabledWeekdays} isDateBlocked={isDateBlocked} isHoliday={isHoliday} locale={locale} />

          {(clearable && value) || todayAllowed ? (
          <div className="mt-2 flex items-center justify-between border-t border-black/5 pt-2 text-sm">
            {clearable && value ? (
              <button type="button" onClick={() => select("")} className="text-rose-700 hover:underline">
                {t.clear}
              </button>
            ) : (
              <span />
            )}
            {/* Only when today may be picked (min, max, disabledWeekdays), so it can't get round them. */}
            {todayAllowed ? (
              <button type="button" onClick={() => select(today)} className="text-logoblue hover:underline">
                {t.today}
              </button>
            ) : null}
          </div>
          ) : null}
        </div>
      ) : null}
    </span>
  );
}

/**
 * The date picker inside a plain (server action) form, in place of <input type="date" name=… defaultValue=…>: the form
 * gets "YYYY-MM-DD" (or "" when empty) under `name`. Optional dates can be cleared; `required` ones stop the form like
 * the native input would.
 */
export function DateInput({
  name,
  defaultValue = "",
  required,
  onChange,
  form,
  ...rest
}: Omit<DatePickerProps, "value" | "onChange" | "clearable"> & {
  name: string;
  defaultValue?: string;
  required?: boolean;
  onChange?: (value: string) => void;
  /** The ID of the form the value is posted with, when the picker isn't inside it. */
  form?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const change = (v: string) => {
    setValue(v);
    onChange?.(v);
  };
  return (
    <span className={rest.wide ? "relative block" : "relative inline-block"}>
      <DatePicker {...rest} value={value} onChange={change} clearable={!required} />
      <FormValue name={name} form={form} value={value} required={required} message={TEXT[rest.locale ?? "en"].pickDate} onRestore={change} />
    </span>
  );
}
