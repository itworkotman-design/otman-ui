"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDayGrid } from "./CalendarDayGrid";
import { addMonths, getMonthLabel, isCalendarDayDisabled, parseIsoDate, pickerStartMonth, toIsoDate, type CalendarLocale } from "./calendar";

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
  /** Extra classes for the trigger button. */
  className?: string;
  /** Fill the width of its column (e.g. in a grid of fields) instead of sitting inline. */
  wide?: boolean;
  "aria-label"?: string;
  title?: string;
};

/**
 * Event a form-restore script dispatches on DateInput's hidden input (detail: "YYYY-MM-DD") to put a date back after a
 * failed save.
 */
export const RESTORE_VALUE = "otman:restore-value";

const TEXT = {
  en: { select: "Select", close: "Close", previous: "Previous", next: "Next", clear: "Clear", today: "Today", empty: "Select date" },
  nb: { select: "Velg", close: "Lukk", previous: "Forrige", next: "Neste", clear: "Tøm", today: "I dag", empty: "Velg dato" },
} as const;

const POPOVER_WIDTH = 320;
const POPOVER_HEIGHT = 420;

const NAV_BUTTON =
  "inline-flex h-9 items-center justify-center rounded-full border border-linePrimary bg-white px-3 text-sm font-medium text-textColorSecond shadow-[0_0_4px_rgba(0,0,0,0.1)] transition-colors duration-200 hover:bg-black/[0.03] hover:text-logoblue";

function formatDisplayDate(value: string, locale: CalendarLocale): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  return date.toLocaleDateString(locale === "nb" ? "nb-NO" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/**
 * The Otman date picker: a button showing the date and a calendar popover; a replacement for <input type="date">.
 * The popover is fixed to the window, so a table's scroll box doesn't clip it, and opens upwards when there's no room
 * below.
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
  className = "",
  wide,
  "aria-label": ariaLabel,
  title,
}: DatePickerProps) {
  const t = TEXT[locale];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number }>({ left: 0 });
  const [visibleMonth, setVisibleMonth] = useState(() => pickerStartMonth(value, openMonth));
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      !!target && (buttonRef.current?.contains(target as Node) || popoverRef.current?.contains(target as Node));
    const onPointerDown = (event: MouseEvent) => {
      if (!inside(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    // Fixed to the window: scrolling the page (not the calendar) would leave it behind.
    const onScroll = (event: Event) => {
      if (!inside(event.target)) setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open) {
      setVisibleMonth(pickerStartMonth(value, openMonth));
      const r = buttonRef.current?.getBoundingClientRect();
      if (r) {
        const left = Math.max(8, Math.min(r.left, window.innerWidth - POPOVER_WIDTH - 8));
        const below = window.innerHeight - r.bottom;
        setPos(below < POPOVER_HEIGHT && r.top > below ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
      }
    }
    setOpen((current) => !current);
  };

  const today = toIsoDate(new Date());
  const todayAllowed = !isCalendarDayDisabled(today, { min, max, disabledWeekdays });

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
        className={`flex w-full ${wide ? "min-w-0" : "min-w-36"} items-center justify-between gap-2 rounded-lg border border-lineSecondary bg-white px-2.5 py-1.5 text-left text-sm focus:border-logoblue focus:outline-none ${className}`}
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
          className="fixed z-50 rounded-xl border border-black/10 bg-white p-3 text-textcolor shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, -1))} className={NAV_BUTTON}>
              {t.previous}
            </button>
            <div className="text-center text-sm font-semibold capitalize text-logoblue">{getMonthLabel(visibleMonth, locale)}</div>
            <button type="button" onClick={() => setVisibleMonth((m) => addMonths(m, 1))} className={NAV_BUTTON}>
              {t.next}
            </button>
          </div>

          <CalendarDayGrid month={visibleMonth} value={value} onSelect={select} min={min} max={max} disabledWeekdays={disabledWeekdays} locale={locale} />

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
  const proxyRef = useRef<HTMLInputElement>(null);
  const change = (v: string) => {
    setValue(v);
    proxyRef.current?.setCustomValidity("");
    onChange?.(v);
  };
  // A failed save puts the date back (RESTORE_VALUE).
  const changeRef = useRef(change);
  useEffect(() => {
    changeRef.current = change;
  });
  useEffect(() => {
    const el = proxyRef.current;
    if (!el) return;
    const onRestore = (e: Event) => changeRef.current(String((e as CustomEvent).detail ?? ""));
    el.addEventListener(RESTORE_VALUE, onRestore);
    return () => el.removeEventListener(RESTORE_VALUE, onRestore);
  }, [required]);
  return (
    <span className={rest.wide ? "relative block" : "relative inline-block"}>
      <DatePicker {...rest} value={value} onChange={change} clearable={!required} />
      {required ? (
        // Carries the value and the "required" check; invisible, under the button, so the browser's message points at it.
        <input
          ref={proxyRef}
          name={name}
          form={form}
          value={value}
          // Not readOnly: the browser skips read-only fields when it checks "required". It can't be typed in anyway.
          onChange={() => {}}
          data-restore=""
          required
          tabIndex={-1}
          aria-hidden="true"
          onInvalid={(e) => e.currentTarget.setCustomValidity(rest.locale === "nb" ? "Velg en dato" : "Pick a date")}
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px border-0 p-0 opacity-0"
        />
      ) : (
        <input ref={proxyRef} type="hidden" name={name} form={form} value={value} data-restore="" />
      )}
    </span>
  );
}
