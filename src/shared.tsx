"use client";

import { useEffect, useRef, useState } from "react";
import { parseIsoDate, type CalendarLocale } from "./calendar";

// Pieces both pickers use: their words, how a date is shown, the popover fixed to the window, and the form input that
// carries a value.

export const TEXT = {
  en: {
    select: "Select",
    close: "Close",
    previous: "Previous",
    next: "Next",
    clear: "Clear",
    today: "Today",
    empty: "Select date",
    emptyRange: "Select dates",
    noStart: "No start",
    noEnd: "No end",
    pickDate: "Pick a date",
    pickStart: "Pick a start date",
    pickEnd: "Pick an end date",
    week: "Week",
    wk: "Wk",
    weekNumber: "Week number",
    weekHint: "Type the week number, e.g. 43 (or 43/2025), then Enter or Tab",
    notAWeek: "Not a week number",
    pickInCalendar: "Pick in calendar",
    pickWeekInCalendar: "Pick a week in the calendar",
    selectWeek: "Select week",
    thisWeek: "This week",
    pickWeek: "Pick a week",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    pickMonth: "Pick a month",
    thisMonth: "This month",
  },
  nb: {
    select: "Velg",
    close: "Lukk",
    previous: "Forrige",
    next: "Neste",
    clear: "Tøm",
    today: "I dag",
    empty: "Velg dato",
    emptyRange: "Velg datoer",
    noStart: "Ingen start",
    noEnd: "Ingen slutt",
    pickDate: "Velg en dato",
    pickStart: "Velg en startdato",
    pickEnd: "Velg en sluttdato",
    week: "Uke",
    wk: "Uke",
    weekNumber: "Ukenummer",
    weekHint: "Skriv ukenummeret, f.eks. 43 (eller 43/2025), og trykk Enter eller Tab",
    notAWeek: "Ikke et ukenummer",
    pickInCalendar: "Velg i kalenderen",
    pickWeekInCalendar: "Velg en uke i kalenderen",
    selectWeek: "Velg uke",
    thisWeek: "Denne uken",
    pickWeek: "Velg en uke",
    previousMonth: "Forrige måned",
    nextMonth: "Neste måned",
    previousYear: "Forrige år",
    nextYear: "Neste år",
    pickMonth: "Velg en måned",
    thisMonth: "Denne måneden",
  },
} as const;

export function formatDisplayDate(value: string, locale: CalendarLocale): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  return date.toLocaleDateString(locale === "nb" ? "nb-NO" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** The trigger button's layout, always. */
export const TRIGGER = "flex w-full items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60";
/** The trigger's default look (border, shape, padding, text size), unless `fieldClassName` replaces it. */
export const TRIGGER_LOOK = "rounded-lg border border-lineSecondary bg-white px-2.5 py-1.5 text-sm focus:border-logoblue focus:outline-none";

export const NAV_BUTTON =
  "inline-flex h-9 items-center justify-center rounded-full border border-linePrimary bg-white px-3 text-sm font-medium text-textColorSecond shadow-[0_0_4px_rgba(0,0,0,0.1)] hover:bg-black/[0.03] hover:text-logoblue";

/** A month arrow that can't be used isn't shown at all; it keeps its space so the month name doesn't move. */
export const navButtonProps = (allowed: boolean) =>
  allowed ? { className: NAV_BUTTON } : { className: `${NAV_BUTTON} invisible`, disabled: true, "aria-hidden": true, tabIndex: -1 };

export const POPOVER = "fixed z-50 rounded-xl border border-black/10 bg-white p-3 text-textcolor shadow-xl";

type Pos = { left: number; top?: number; bottom?: number };

/**
 * A popover fixed to the window under its anchor (the field that opens it; above it when there's no room below), so a
 * table's scroll box doesn't clip it. It closes on a click outside, Escape, scrolling the page and resizing the window.
 */
export function useAnchoredPopover<T extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos>({ left: 0 });
  const anchorRef = useRef<T>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      !!target && (anchorRef.current?.contains(target as Node) || popoverRef.current?.contains(target as Node));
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

  /** Places the popover (`width` × `height` px) by the anchor; call just before opening. */
  const place = (width: number, height: number) => {
    const r = anchorRef.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom;
    setPos(below < height && r.top > below ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };

  return { open, setOpen, pos, place, anchorRef, popoverRef };
}

/**
 * Event a form-restore script dispatches on a picker's form input (detail: "YYYY-MM-DD") to put a date back after a
 * failed save.
 */
export const RESTORE_VALUE = "otman:restore-value";

/**
 * The input that posts a picker's value with its form. `required`: an invisible input under the picker that stops the
 * form like a native required field (with `message`); otherwise a hidden input. Listens for RESTORE_VALUE.
 */
export function FormValue({
  name,
  form,
  value,
  required,
  message,
  onRestore,
}: {
  name: string;
  form?: string;
  value: string;
  required?: boolean;
  message: string;
  onRestore: (value: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const restoreRef = useRef(onRestore);
  useEffect(() => {
    restoreRef.current = onRestore;
  });
  useEffect(() => {
    ref.current?.setCustomValidity("");
  }, [value]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const restore = (e: Event) => restoreRef.current(String((e as CustomEvent).detail ?? ""));
    el.addEventListener(RESTORE_VALUE, restore);
    return () => el.removeEventListener(RESTORE_VALUE, restore);
  }, [required]);

  return required ? (
    <input
      ref={ref}
      name={name}
      form={form}
      value={value}
      // Not readOnly: the browser skips read-only fields when it checks "required". It can't be typed in anyway.
      onChange={() => {}}
      data-restore=""
      required
      tabIndex={-1}
      aria-hidden="true"
      onInvalid={(e) => e.currentTarget.setCustomValidity(message)}
      className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px border-0 p-0 opacity-0"
    />
  ) : (
    <input ref={ref} type="hidden" name={name} form={form} value={value} data-restore="" />
  );
}
