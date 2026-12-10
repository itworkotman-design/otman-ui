"use client";

import { useState } from "react";
import {
  WEEKDAY_LABELS,
  addDaysIso,
  addMonths,
  buildCalendarDays,
  getMonthLabel,
  getWeekendDay,
  isoWeek,
  parseIsoDate,
  pickerStartMonth,
  toIsoDate,
  weekFromText,
  weekStartIso,
  type CalendarLocale,
} from "./calendar";
import { FormValue, NAV_BUTTON, POPOVER, TEXT, useAnchoredPopover } from "./shared";

const POPOVER_WIDTH = 340;
const POPOVER_HEIGHT = 420;

const dateText = (iso: string, locale: CalendarLocale, withYear: boolean) => {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return d.toLocaleDateString(locale === "nb" ? "nb-NO" : "en-GB", withYear ? { day: "2-digit", month: "2-digit", year: "numeric" } : { day: "2-digit", month: "2-digit" });
};

/** "19/10–25/10/2026": a week's Monday to Sunday. */
function weekDays(monday: string, locale: CalendarLocale): string {
  return `${dateText(monday, locale, false)}–${dateText(addDaysIso(monday, 6), locale, true)}`;
}

/** "Week 43 · 19/10–25/10/2026". */
export function weekLabel(monday: string, locale: CalendarLocale = "en"): string {
  return `${TEXT[locale].week} ${isoWeek(monday).week} · ${weekDays(monday, locale)}`;
}

export type WeekPickerProps = {
  /** The week's Monday ("YYYY-MM-DD") or "". */
  value: string;
  onChange: (monday: string) => void;
  /** The month to open on (and to read a typed week number near) while empty ("YYYY-MM"); else today's. */
  openMonth?: string | null;
  locale?: CalendarLocale;
  "aria-label"?: string;
};

/**
 * The Otman week picker: the date picker's calendar with the ISO week numbers down the side; clicking any day picks its
 * whole Monday–Sunday week. Or type the week number ("43", "43/2025") and press Enter or Tab to go on to the next field.
 */
export function WeekPicker({ value, onChange, openMonth, locale = "en", "aria-label": ariaLabel }: WeekPickerProps) {
  const t = TEXT[locale];
  const { open, setOpen, pos, place, anchorRef: boxRef, popoverRef } = useAnchoredPopover<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const [visibleMonth, setVisibleMonth] = useState(() => pickerStartMonth(value, openMonth));
  const [textEl, setTextEl] = useState<HTMLInputElement | null>(null);
  // The typed week number; follows the value when it's picked in the calendar.
  const weekText = (v: string) => (v ? String(isoWeek(v).week) : "");
  const [text, setText] = useState(() => weekText(value));
  const [bad, setBad] = useState(false);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setText(weekText(value));
    setBad(false);
  }

  const toggleOpen = () => {
    if (!open) {
      setVisibleMonth(pickerStartMonth(value, openMonth));
      place(POPOVER_WIDTH, POPOVER_HEIGHT);
    }
    setOpen((o) => !o);
  };

  const pick = (monday: string) => {
    onChange(monday);
    setOpen(false);
    textEl?.focus();
  };

  /** Reads the typed week: empty clears it, a week number picks that week (nearest the open month). False when unreadable. */
  const commit = () => {
    if (!text.trim()) {
      if (value) onChange("");
      setBad(false);
      return true;
    }
    const near = pickerStartMonth("", openMonth);
    const monday = weekFromText(text, new Date(near.getFullYear(), near.getMonth(), 15));
    if (!monday) {
      setBad(true);
      return false;
    }
    setBad(false);
    if (monday !== value) onChange(monday);
    else setText(weekText(value));
    return true;
  };

  /** Enter: take the typed week and go on to the next field, like Tab (not submitting the form). */
  const onTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && e.altKey) {
      e.preventDefault();
      if (!open) toggleOpen();
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!commit()) return;
    setOpen(false);
    const scope = e.currentTarget.form ?? document.body;
    const fields = Array.from(scope.querySelectorAll<HTMLElement>("input, select, textarea, button")).filter(
      (el) => !boxRef.current?.contains(el) && el.tabIndex >= 0 && !(el as HTMLInputElement).disabled && (el as HTMLInputElement).type !== "hidden",
    );
    const next = fields.find((el) => e.currentTarget.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    next?.focus();
  };

  const days = buildCalendarDays(visibleMonth);
  const weeks = Array.from({ length: 6 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const today = toIsoDate(new Date());

  return (
    <span className="relative inline-block">
      <div
        ref={boxRef}
        className={`flex w-full min-w-64 items-stretch overflow-hidden rounded-lg border bg-white text-sm focus-within:border-logoblue ${
          bad ? "border-rose-400" : "border-lineSecondary"
        }`}
      >
        {/* The week number: just two digits wide (typing "43/2025" scrolls inside it). */}
        <span className="flex items-center gap-1.5 py-1.5 pr-1.5 pl-2.5" onClick={() => textEl?.focus()}>
          <span className="text-textColorThird">{t.week}</span>
          <input
            ref={setTextEl}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setBad(false);
            }}
            onBlur={commit}
            onKeyDown={onTextKeyDown}
            inputMode="numeric"
            autoComplete="off"
            aria-label={ariaLabel ?? t.weekNumber}
            aria-invalid={bad}
            title={t.weekHint}
            className="w-[2.6ch] min-w-0 rounded-none border-0 bg-transparent p-0 text-center font-medium tabular-nums text-textcolor focus:outline-none"
          />
        </span>
        {/* The rest of the field opens the calendar. */}
        <button
          type="button"
          tabIndex={-1}
          onClick={toggleOpen}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={t.pickWeekInCalendar}
          className="flex flex-1 items-center justify-between gap-2 border-l border-black/10 py-1.5 pr-2.5 pl-2 text-left hover:bg-black/[0.03]"
        >
          <span className={`whitespace-nowrap text-xs tabular-nums ${bad ? "text-rose-700" : "text-textColorThird"}`}>
            {bad ? t.notAWeek : value ? weekDays(value, locale) : t.pickInCalendar}
          </span>
          <span className="text-xs text-textColorThird">{open ? t.close : t.select}</span>
        </button>
      </div>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={ariaLabel ?? t.selectWeek}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: POPOVER_WIDTH, maxWidth: "calc(100vw - 16px)" }}
          className={POPOVER}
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

          <div className="grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 text-center text-xs text-textColorThird">
            <div className="py-1">{t.wk}</div>
            {WEEKDAY_LABELS[locale].map((label, i) => (
              <div key={label} className={`py-1 ${i === 5 ? "text-orange-600" : i === 6 ? "text-red-600" : ""}`}>
                {label}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1" onMouseLeave={() => setHover(null)}>
            {weeks.map((week) => {
              const monday = weekStartIso(week[0].iso);
              const selected = monday === value;
              const hovered = !selected && monday === hover;
              return (
                <button
                  key={monday}
                  type="button"
                  onClick={() => pick(monday)}
                  onMouseEnter={() => setHover(monday)}
                  onFocus={() => setHover(monday)}
                  aria-label={weekLabel(monday, locale)}
                  aria-pressed={selected}
                  className={`grid grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 rounded-md ${selected ? "bg-logoblue text-white" : hovered ? "bg-black/5" : ""}`}
                >
                  <span className={`flex h-10 items-center justify-center text-xs font-semibold ${selected ? "text-white" : "text-logoblue"}`}>
                    {isoWeek(monday).week}
                  </span>
                  {week.map((day) => {
                    const weekend = getWeekendDay(day.iso);
                    const color = selected
                      ? "font-bold text-white"
                      : !day.inCurrentMonth
                        ? weekend === "saturday"
                          ? "text-orange-300"
                          : weekend === "sunday"
                            ? "text-red-300"
                            : "text-neutral-300"
                        : weekend === "saturday"
                          ? "text-orange-600"
                          : weekend === "sunday"
                            ? "text-red-600"
                            : "text-textcolor";
                    return (
                      <span
                        key={day.iso}
                        className={`flex h-10 items-center justify-center rounded-md text-sm ${color} ${day.iso === today && !selected ? "ring-1 ring-logoblue" : ""}`}
                      >
                        {day.dayOfMonth}
                      </span>
                    );
                  })}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex justify-end border-t border-black/5 pt-2 text-sm">
            <button type="button" onClick={() => pick(weekStartIso(today))} className="text-logoblue hover:underline">
              {t.thisWeek}
            </button>
          </div>
        </div>
      ) : null}
    </span>
  );
}

/**
 * The week picker inside a plain form: sends the week's Monday under `fromName` and its Sunday under `toName`
 * ("YYYY-MM-DD"), like two date inputs would. `required` stops the form while no week is picked.
 */
export function WeekInput({
  fromName,
  toName,
  defaultMonday = "",
  required,
  onChange,
  form,
  ...rest
}: Omit<WeekPickerProps, "value" | "onChange"> & {
  fromName: string;
  toName: string;
  defaultMonday?: string;
  required?: boolean;
  onChange?: (monday: string) => void;
  /** The ID of the form the values are posted with, when the picker isn't inside it. */
  form?: string;
}) {
  const [monday, setMonday] = useState(defaultMonday);
  const change = (m: string) => {
    setMonday(m);
    onChange?.(m);
  };
  const t = TEXT[rest.locale ?? "en"];
  return (
    <span className="relative inline-block">
      <WeekPicker {...rest} value={monday} onChange={change} aria-label={rest["aria-label"] ?? t.week} />
      <FormValue name={fromName} form={form} value={monday} required={required} message={t.pickWeek} onRestore={(m) => change(m ? weekStartIso(m) : "")} />
      {/* The Sunday follows from the Monday; a restored value for it is ignored. */}
      <FormValue name={toName} form={form} value={monday ? addDaysIso(monday, 6) : ""} message={t.pickWeek} onRestore={() => {}} />
    </span>
  );
}
