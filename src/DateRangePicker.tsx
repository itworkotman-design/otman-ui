"use client";

import { useState } from "react";
import { CalendarDayGrid } from "./CalendarDayGrid";
import { addMonths, canShowNextMonth, canShowPreviousMonth, getMonthLabel, pickerStartMonth, type CalendarLocale } from "./calendar";
import { FormValue, NAV_BUTTON, POPOVER, TEXT, TRIGGER, TRIGGER_LOOK, formatDisplayDate, useAnchoredPopover } from "./shared";

/** A date range: "YYYY-MM-DD" ends, "" for an open end. */
export type DateRange = { from: string; to: string };

export type DateRangePickerProps = {
  /** Put on the trigger button, so scroll/focus-to-field works. */
  id?: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
  min?: string;
  max?: string;
  /** Date.getDay() numbering (0 = Sunday). */
  disabledWeekdays?: number[];
  locale?: CalendarLocale;
  placeholder?: string;
  /** The month to open on while empty ("YYYY-MM"); else today's. */
  openMonth?: string | null;
  /** The range may have no start ("No start" in the calendar). */
  openStart?: boolean;
  /** The range may have no end ("No end" in the calendar). */
  openEnd?: boolean;
  /** Shows "Clear" in the calendar, for ranges that may be empty. */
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

const MONTH_WIDTH = 300;
const POPOVER_HEIGHT = 470;
/** Two months side by side from this window width; one below it (phones). */
const TWO_MONTHS_FROM = 720;

/**
 * The Otman date range picker: one field for a start and an end date (never two fields). Click the start, then the
 * end; the days between are tinted. An earlier second click swaps the ends. Closing before the end is picked changes
 * nothing.
 */
export function DateRangePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabledWeekdays,
  locale = "en",
  placeholder,
  openMonth,
  openStart,
  openEnd,
  clearable,
  isDateBlocked,
  isHoliday,
  disabled,
  className = "",
  fieldClassName,
  wide,
  "aria-label": ariaLabel,
  title,
}: DateRangePickerProps) {
  const t = TEXT[locale];
  const { open, setOpen, pos, place, anchorRef: buttonRef, popoverRef } = useAnchoredPopover();
  const [months, setMonths] = useState(1);
  const [visibleMonth, setVisibleMonth] = useState(() => pickerStartMonth(value.from || value.to, openMonth, min, max));
  // What's picked so far while open, and which end the next click sets.
  const [draft, setDraft] = useState<DateRange>(value);
  const [stage, setStage] = useState<"start" | "end">("start");

  const empty = !value.from && !value.to;
  const label = empty
    ? (placeholder ?? t.emptyRange)
    : `${value.from ? formatDisplayDate(value.from, locale) : t.noStart} – ${value.to ? formatDisplayDate(value.to, locale) : t.noEnd}`;

  const toggleOpen = () => {
    if (!open) {
      const count = window.innerWidth >= TWO_MONTHS_FROM ? 2 : 1;
      setMonths(count);
      setDraft(value);
      setStage("start");
      setVisibleMonth(pickerStartMonth(value.from || value.to, openMonth, min, max));
      place(MONTH_WIDTH * count + 24 + (count - 1) * 16, POPOVER_HEIGHT);
    }
    setOpen((current) => !current);
  };

  const commit = (range: DateRange) => {
    onChange(range);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const pickDay = (iso: string) => {
    if (stage === "start") {
      setDraft({ from: iso, to: "" });
      setStage("end");
      return;
    }
    const from = draft.from;
    commit(from && iso < from ? { from: iso, to: from } : { from, to: iso });
  };

  const showNoStart = stage === "start" && !!openStart;
  const showClear = stage === "start" && !!clearable && !empty;
  const showNoEnd = stage === "end" && !!openEnd && !!draft.from;
  const shown = Array.from({ length: months }, (_, i) => addMonths(visibleMonth, i));
  const cols = months === 2 ? "grid-cols-2" : "grid-cols-1";
  const link = "text-logoblue hover:underline";

  return (
    <span className={wide ? "relative block" : "relative inline-block"}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        onClick={toggleOpen}
        aria-label={ariaLabel ? `${ariaLabel}: ${empty ? t.emptyRange : label}` : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={title}
        disabled={disabled}
        className={`${TRIGGER} ${fieldClassName ?? TRIGGER_LOOK} ${wide ? "min-w-0" : "min-w-56"} ${className}`}
      >
        <span className={`truncate whitespace-nowrap tabular-nums ${empty ? "text-black/35" : "text-textcolor"}`}>{label}</span>
        <span className="text-xs text-textColorThird">{open ? t.close : t.select}</span>
      </button>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={ariaLabel ?? t.emptyRange}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, maxWidth: "calc(100vw - 16px)" }}
          className={POPOVER}
        >
          <div className="mb-2 flex items-center gap-2">
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, -1))} disabled={!canShowPreviousMonth(visibleMonth, min)} className={NAV_BUTTON}>
              {t.previous}
            </button>
            <div className={`grid flex-1 gap-4 ${cols}`}>
              {shown.map((m) => (
                <div key={m.getTime()} className="text-center text-sm font-semibold capitalize text-logoblue">
                  {getMonthLabel(m, locale)}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, 1))} disabled={!canShowNextMonth(shown[shown.length - 1], max)} className={NAV_BUTTON}>
              {t.next}
            </button>
          </div>

          <div className={`grid gap-4 ${cols}`}>
            {shown.map((m) => (
              <div key={m.getTime()} style={{ width: MONTH_WIDTH, maxWidth: "100%" }}>
                <CalendarDayGrid
                  month={m}
                  value=""
                  rangeFrom={draft.from}
                  rangeTo={draft.to}
                  onSelect={pickDay}
                  min={min}
                  max={max}
                  disabledWeekdays={disabledWeekdays}
                  isDateBlocked={isDateBlocked}
                  isHoliday={isHoliday}
                  locale={locale}
                />
              </div>
            ))}
          </div>

          {showNoStart || showClear || showNoEnd ? (
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-black/5 pt-2 text-sm">
            <span className="flex gap-3">
              {showNoStart ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ from: "", to: "" });
                    setStage("end");
                  }}
                  className={link}
                >
                  {t.noStart}
                </button>
              ) : null}
              {showClear ? (
                <button type="button" onClick={() => commit({ from: "", to: "" })} className="text-rose-700 hover:underline">
                  {t.clear}
                </button>
              ) : null}
            </span>
            {showNoEnd ? (
              <button type="button" onClick={() => commit({ from: draft.from, to: "" })} className={link}>
                {t.noEnd}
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
 * The range picker inside a plain (server action) form, in place of two <input type="date"> fields: the form gets
 * "YYYY-MM-DD" (or "" for an open end) under `fromName` and `toName`. An end that isn't required may be left open.
 */
export function DateRangeInput({
  fromName,
  toName,
  defaultFrom = "",
  defaultTo = "",
  requireStart,
  requireEnd,
  onChange,
  form,
  ...rest
}: Omit<DateRangePickerProps, "value" | "onChange" | "openStart" | "openEnd" | "clearable"> & {
  fromName: string;
  toName: string;
  defaultFrom?: string;
  defaultTo?: string;
  requireStart?: boolean;
  requireEnd?: boolean;
  onChange?: (value: DateRange) => void;
  /** The ID of the form the values are posted with, when the picker isn't inside it. */
  form?: string;
}) {
  const [value, setValue] = useState<DateRange>({ from: defaultFrom, to: defaultTo });
  const change = (v: DateRange) => {
    setValue(v);
    onChange?.(v);
  };
  const t = TEXT[rest.locale ?? "en"];
  return (
    <span className={rest.wide ? "relative block" : "relative inline-block"}>
      <DateRangePicker {...rest} value={value} onChange={change} openStart={!requireStart} openEnd={!requireEnd} clearable={!requireStart && !requireEnd} />
      <FormValue name={fromName} form={form} value={value.from} required={requireStart} message={t.pickStart} onRestore={(from) => setValue((v) => ({ ...v, from }))} />
      <FormValue name={toName} form={form} value={value.to} required={requireEnd} message={t.pickEnd} onRestore={(to) => setValue((v) => ({ ...v, to }))} />
    </span>
  );
}
