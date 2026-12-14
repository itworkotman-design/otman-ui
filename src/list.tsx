"use client";

import type { MouseEvent, ReactNode } from "react";

import type { RenderLink } from "./page";

// The pieces of a list someone looks through: its table, sortable headers, a search field and filter pills. The rows (and
// what a sort or filter does) are the app's. The table looks like the one in Otman's user management.

/**
 * A list's table: rounded, with a light blue header. `head`: the header cells (SortTh, or a plain th). `children`: the
 * rows (ListRow). `empty`: what to say under the header when there are none.
 */
export function ListTable({ head, empty, children }: { head: ReactNode; empty?: string; children?: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[20px] border border-black/8 bg-white">
      <table
        className={
          "w-full border-collapse text-left " +
          "[&_td:first-child]:pl-7 [&_td:last-child]:pr-7 [&_th:first-child]:pl-7 [&_th:last-child]:pr-7 " +
          "[&_th]:border-0 [&_th]:bg-logoblue/4 [&_th]:px-4 [&_th]:py-3.5 [&_th]:text-xs [&_th]:font-bold [&_th]:tracking-wide [&_th]:whitespace-nowrap [&_th]:text-logoblue [&_th]:uppercase " +
          "[&_td]:border-0 [&_td]:border-t [&_td]:border-black/6 [&_td]:px-4 [&_td]:py-4 [&_td]:align-middle [&_td]:text-[13px] [&_td]:text-textColorSecond"
        }
      >
        <thead>
          <tr>{head}</tr>
        </thead>
        <tbody>
          {children}
          {empty && (
            <tr>
              <td colSpan={100} className="text-center">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const OWN_CLICK = "a, button, input, select, textarea, label";

/**
 * A list's row: a click anywhere on it opens its link (the first one in it, e.g. PersonCell in a link), as a click on the
 * link would: with Ctrl, or the middle button, in a new tab. Its other links and buttons keep their own click. `opens`
 * false: it isn't clickable (the list is being edited).
 */
export function ListRow({ opens = true, children }: { opens?: boolean; children: ReactNode }) {
  const linkOf = (e: MouseEvent<HTMLTableRowElement>) =>
    e.target instanceof Element && !e.target.closest(OWN_CLICK) ? e.currentTarget.querySelector<HTMLAnchorElement>("a[href]") : null;
  if (!opens) return <tr>{children}</tr>;
  return (
    <tr
      className="cursor-pointer hover:bg-black/3"
      onClick={(e) => {
        // Text being selected in the row (to copy an address) isn't a click on it.
        if (window.getSelection()?.toString()) return;
        const { ctrlKey, metaKey, shiftKey } = e;
        linkOf(e)?.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }));
      }}
      onAuxClick={(e) => {
        const link = e.button === 1 ? linkOf(e) : null;
        if (link) window.open(link.href, "_blank", "noopener");
      }}
    >
      {children}
    </tr>
  );
}

/** A person in a list: their initial in a circle, and their name over their email address (only that without a name). */
export function PersonCell({ name, email }: { name: string; email: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span aria-hidden className="grid h-9.5 w-9.5 shrink-0 place-items-center rounded-full bg-logoblue text-[13px] font-bold text-white">
        {(name || email).trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-textcolor">{name || email}</span>
        {name && <span className="block truncate text-[12.5px] text-textColorThird">{email}</span>}
      </span>
    </span>
  );
}

/**
 * A sortable column header. Only a sort the person picked shows: that column has ↑ or ↓. The list's own default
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
  const className = "group/sort inline-flex cursor-pointer items-center select-none [text-transform:inherit]";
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

/** A status' colour: amber for what needs attention, emerald for done, sky for under way, red for turned down. */
export type Tone = "neutral" | "amber" | "sky" | "emerald" | "red";

const PILL: Record<Tone, string> = {
  neutral: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  amber: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
  sky: "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
  red: "border-red-200 bg-red-50 text-red-900 hover:bg-red-100",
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

// The colours of Otman's user management (Online, Disabled); grey and amber dark enough to read as text.
const STATUS: Record<Tone, string> = {
  neutral: "text-textColorThird",
  amber: "text-amber-700",
  sky: "text-logoblue",
  emerald: "text-[#2e9e6b]",
  red: "text-[#c0392b]",
};

/** A row's status in its colour, with a dot before it. */
export function StatusTag({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap ${STATUS[tone]}`}>
      <span aria-hidden className="h-1.75 w-1.75 shrink-0 rounded-full bg-current" />
      {children}
    </span>
  );
}
