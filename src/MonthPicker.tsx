"use client";

import { useState } from "react";
import { addMonthKey, currentMonthKey, monthKeyLabel, shortMonthNames, type CalendarLocale } from "./calendar";
import { NAV_BUTTON, POPOVER, TEXT, useAnchoredPopover } from "./shared";

const POPOVER_WIDTH = 288;
const POPOVER_HEIGHT = 260;

function Chevron({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className={`h-4 w-4 ${back ? "rotate-180" : ""}`} aria-hidden>
      <path d="m8 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type MonthPickerProps = {
  /** The month shown, "YYYY-MM". */
  value: string;
  /** A month was picked (arrows, the calendar, or This month). For a page's month, e.g. router.push to it. */
  onChange: (month: string) => void;
  locale?: CalendarLocale;
  "aria-label"?: string;
};

/**
 * The Otman month picker: ‹ Oct 2026 ›. The arrows step a month; the middle opens the year's months (the same look as
 * the date picker) with arrows for the year, and This month.
 */
export function MonthPicker({ value, onChange, locale = "en", "aria-label": ariaLabel }: MonthPickerProps) {
  const t = TEXT[locale];
  const { open, setOpen, pos, place, anchorRef, popoverRef } = useAnchoredPopover<HTMLDivElement>();
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const now = currentMonthKey();

  const pick = (m: string) => {
    setOpen(false);
    if (m !== value) onChange(m);
  };
  const arrow = "flex items-center px-2 text-textColorSecond hover:bg-black/[0.03] hover:text-logoblue";

  return (
    <span className="relative inline-block">
      <div ref={anchorRef} aria-label={ariaLabel} className="flex items-stretch overflow-hidden rounded-lg border border-lineSecondary bg-white text-sm">
        <button type="button" onClick={() => onChange(addMonthKey(value, -1))} aria-label={t.previousMonth} className={arrow}>
          <Chevron back />
        </button>
        <button
          type="button"
          onClick={() => {
            if (!open) {
              setYear(Number(value.slice(0, 4)));
              place(POPOVER_WIDTH, POPOVER_HEIGHT);
            }
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="min-w-28 border-x border-lineSecondary px-3 py-1.5 font-medium text-textcolor hover:bg-black/[0.03] hover:text-logoblue"
        >
          {monthKeyLabel(value, locale, true)}
        </button>
        <button type="button" onClick={() => onChange(addMonthKey(value, 1))} aria-label={t.nextMonth} className={arrow}>
          <Chevron />
        </button>
      </div>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t.pickMonth}
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: POPOVER_WIDTH, maxWidth: "calc(100vw - 16px)" }}
          className={POPOVER}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button type="button" onClick={() => setYear((y) => y - 1)} className={NAV_BUTTON} aria-label={t.previousYear}>
              <Chevron back />
            </button>
            <div className="text-sm font-semibold text-logoblue">{year}</div>
            <button type="button" onClick={() => setYear((y) => y + 1)} className={NAV_BUTTON} aria-label={t.nextYear}>
              <Chevron />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {shortMonthNames(locale).map((label, i) => {
              const key = `${year}-${String(i + 1).padStart(2, "0")}`;
              const selected = key === value;
              const isNow = key === now;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pick(key)}
                  aria-pressed={selected}
                  className={`rounded-lg px-2 py-2 text-sm ${
                    selected
                      ? "bg-logoblue font-semibold text-white"
                      : isNow
                        ? "border border-logoblue font-semibold text-logoblue hover:bg-logoblue/10"
                        : "text-textColorSecond hover:bg-logoblue/10 hover:text-logoblue"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-end border-t border-black/5 pt-2 text-sm">
            <button type="button" onClick={() => pick(now)} className="text-logoblue hover:underline">
              {t.thisMonth}
            </button>
          </div>
        </div>
      ) : null}
    </span>
  );
}
