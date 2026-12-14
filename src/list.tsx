"use client";

import type { ReactNode } from "react";

import type { RenderLink } from "./page";

// The pieces of a list someone looks through: sortable headers, a search field and filter pills. The list itself (and
// what a sort or filter does) is the app's.

/**
 * A sortable column header. Only a sort the person picked shows: that column darker with ↑ or ↓. The list's own default
 * order (`implied`) carries no arrow, and the other columns hint ↕ on hover. Either `onSort`, for a list sorted in the
 * browser, or `href` (the page sorted by this column) with the app's `renderLink`.
 */
export function SortTh({
  label,
  active,
  implied = false,
  dir,
  right,
  onSort,
  href,
  renderLink = ({ href, className, children }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}: {
  label: string;
  active: boolean;
  implied?: boolean;
  dir: "asc" | "desc";
  right?: boolean;
  onSort?: () => void;
  href?: string;
  renderLink?: RenderLink;
}) {
  const shown = active && !implied;
  const className = `group/sort inline-flex cursor-pointer items-center select-none ${shown ? "text-slate-900" : "hover:text-slate-900"}`;
  const content = (
    <>
      {label}
      {shown ? (
        <span className="ml-1">{dir === "asc" ? "↑" : "↓"}</span>
      ) : (
        <span aria-hidden className="ml-1 opacity-0 group-hover/sort:opacity-50">
          ↕
        </span>
      )}
    </>
  );
  return (
    <th className={right ? "text-right" : undefined} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      {href !== undefined ? (
        renderLink({ href, className, children: content })
      ) : (
        <button type="button" onClick={onSort} className={className}>
          {content}
        </button>
      )}
    </th>
  );
}

/** A search field with a magnifying glass; `label` is its name for screen readers (and its tooltip). */
export function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <span className="relative block w-64 max-w-full">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden>
        <circle cx="8.5" cy="8.5" r="5.5" />
        <path d="m13 13 4 4" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        aria-label={label}
        title={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // The list may be inside a page's form: Enter there would save it.
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        className="w-full rounded-lg border border-lineSecondary bg-white py-1.5 pr-2.5 text-sm text-textcolor focus:border-logoblue focus:outline-none"
        // Inline: an app's own input styles may set the padding, and the text would lie under the icon.
        style={{ paddingLeft: "2rem" }}
      />
    </span>
  );
}

/** A status' colour, light: amber for what needs attention, emerald for done, sky for under way. */
export type Tone = "neutral" | "amber" | "sky" | "emerald";

const PILL: Record<Tone, string> = {
  neutral: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  amber: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
  sky: "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
};

/** One filter's choices as pills, each with how many rows it gives. */
export function FilterPills<K extends string>({
  label,
  choices,
  picked,
  onPick,
}: {
  /** What it filters, for screen readers. */
  label: string;
  choices: { key: K; label: string; count: number; tone?: Tone }[];
  picked: K;
  onPick: (key: K) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {choices.map((choice) => {
        const on = choice.key === picked;
        return (
          <button
            key={choice.key}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(choice.key)}
            className={`cursor-pointer rounded-full border px-4 py-1 text-sm ${on ? "border-logoblue bg-logoblue text-white" : PILL[choice.tone ?? "neutral"]}`}
          >
            {choice.label} <span className={`ml-1 tabular-nums ${on ? "text-white/80" : "opacity-70"}`}>{choice.count}</span>
          </button>
        );
      })}
    </div>
  );
}

const TAG: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700",
  amber: "bg-amber-100 text-amber-800",
  sky: "bg-sky-100 text-sky-800",
  emerald: "bg-emerald-100 text-emerald-800",
};

/** A row's status as a small tinted label, in the colour its filter pill has. */
export function StatusTag({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TAG[tone]}`}>{children}</span>;
}
