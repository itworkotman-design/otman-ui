"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { buttonClass, ghostIconButtonClass, iconButtonClass } from "./buttons";
import { FORM_RESTORED } from "./formRestore";
import { AddLabel, CheckIcon, CloseIcon, TrashIcon } from "./icons";

/** How an app draws a link to one of its own pages (e.g. with next/link), so the package needs no router. */
export type RenderLink = (props: { href: string; className: string; children: ReactNode }) => ReactNode;

const plainLink: RenderLink = ({ href, className, children }) => (
  <a href={href} className={className}>
    {children}
  </a>
);

/** "← People": small and muted, above a page's heading. */
export function BackLink({ href, label, renderLink = plainLink }: { href: string; label: string; renderLink?: RenderLink }) {
  return <>{renderLink({ href, className: "text-sm text-textColorThird hover:underline", children: `← ${label}` })}</>;
}

/**
 * A button for an action that has an icon everyone knows (edit, close, undo, send…): only the icon, `children`, with
 * `label` as its tooltip and its name for screen readers. `primary`: the page's main button, in solid blue.
 */
export function IconButton({
  label,
  primary = false,
  type = "button",
  children,
  ...rest
}: { label: string; primary?: boolean; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title" | "aria-label" | "className">) {
  return (
    <button {...rest} type={type} title={label} aria-label={label} className={primary ? iconButtonClass : ghostIconButtonClass}>
      {children}
    </button>
  );
}

/** A page's heading (h1), with `back` (a BackLink) above it and the page's actions (`children`) on its right. */
export function PageHeader({ title, back, children }: { title: string; back?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        {back}
        <h1>{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/**
 * A block of a page with a title and an optional `aside` at its top right. Blocks are set apart by space, never by
 * lines. `page` makes the title the page's heading (h1), with `back` above it.
 */
export function Section({
  title,
  aside,
  page = false,
  back,
  children,
}: {
  title: string;
  aside?: ReactNode;
  page?: boolean;
  back?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      {page ? (
        <PageHeader title={title} back={back}>
          {aside}
        </PageHeader>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>{title}</h2>
          {aside && <div className="flex flex-wrap items-center gap-2">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * A Section with an add button at its top right: pressing it opens `panel` (e.g. a small form) above the section's
 * content, and the ✕ that takes its place closes it again. `tools` sit left of the button. The panel stays in the page while closed
 * (hidden), so a failed save can put its fields back and open it (FormRestore). `onClose`: the ✕ was pressed, so the page
 * can forget what the panel showed (a failed save's error, which would otherwise be there when it's opened again).
 */
export function SectionWithAdd({
  title,
  add,
  panel,
  defaultOpen = false,
  onClose,
  tools,
  page,
  back,
  children,
}: {
  title: string;
  add: string;
  panel: ReactNode;
  defaultOpen?: boolean;
  onClose?: () => void;
  tools?: ReactNode;
  page?: boolean;
  back?: ReactNode;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onRestored = () => setOpen(true);
    el.addEventListener(FORM_RESTORED, onRestored);
    return () => el.removeEventListener(FORM_RESTORED, onRestored);
  }, []);
  return (
    <Section
      title={title}
      page={page}
      back={back}
      aside={
        <>
          {tools}
          {open ? (
            <IconButton
              label="Close"
              onClick={() => {
                setOpen(false);
                onClose?.();
              }}
            >
              <CloseIcon />
            </IconButton>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
              <AddLabel text={add} />
            </button>
          )}
        </>
      }
    >
      <div ref={panelRef} hidden={!open} className="rounded-lg bg-slate-50 p-4">
        {panel}
      </div>
      {children}
    </Section>
  );
}

/** A failed save's message, above the form: plain text in a light red box. Nothing without an error. */
export function FormError({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
}

/** An empty list: one short line (the add button is the section's own). */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-textColorThird">{children}</p>;
}

/**
 * A read-only value drawn like an input (bordered box, same size), so a section looks the same before and after Edit.
 * Fixed height, and a non-breaking space when empty, so every box is the same size with or without a value.
 */
export function ReadBox({ children, className = "", title }: { children?: ReactNode; className?: string; title?: string }) {
  return (
    <div
      title={title}
      className={`box-border h-8.5 truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm leading-5 text-textcolor ${className}`}
    >
      {children === null || children === undefined || children === "" ? " " : children}
    </div>
  );
}

/** A label above a ReadBox, like a <label> around an input. */
export function ReadField({ label, value, className, title }: { label: string; value?: ReactNode; className?: string; title?: string }) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <span className="text-textColorSecond">{label}</span>
      <ReadBox className={className} title={title}>
        {value}
      </ReadBox>
    </div>
  );
}

/**
 * A row's bin button: hides the row at once and marks it for deletion (a hidden `name` = "on"), so it's deleted when
 * the page is saved; Cancel brings it back, as nothing is saved yet. The row is the closest table row, list item or
 * element with data-row; its fields stop being required, so a hidden row can't block Save.
 */
export function RemoveRow({ name, title = "Remove" }: { name: string; title?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [removed, setRemoved] = useState(false);

  const remove = () => {
    const row = ref.current?.closest<HTMLElement>("tr, li, [data-row]") ?? ref.current?.parentElement;
    if (row) {
      row.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[required]").forEach((el) => (el.required = false));
      row.hidden = true;
    }
    setRemoved(true);
  };

  return (
    <>
      {removed && <input type="hidden" name={name} value="on" />}
      <button
        ref={ref}
        type="button"
        onClick={remove}
        title={title}
        aria-label="Remove"
        className="cursor-pointer rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
      >
        <TrashIcon />
      </button>
    </>
  );
}

/**
 * A short green message (e.g. "Saved") at the bottom right of the screen, over the page so nothing moves. It shows and
 * goes without moving in or out. `clearParam`: the query parameter that asked for it (e.g. ?saved=1), taken out of the
 * address so a reload or Back doesn't show it again.
 */
export function Toast({ message, clearParam, ms = 2500 }: { message: string; clearParam?: string; ms?: number }) {
  const [shown, setShown] = useState(true);

  useEffect(() => {
    if (clearParam) {
      const url = new URL(window.location.href);
      if (url.searchParams.has(clearParam)) {
        url.searchParams.delete(clearParam);
        window.history.replaceState(window.history.state, "", url);
      }
    }
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [clearParam, ms]);

  if (!shown) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 shadow-lg"
    >
      <CheckIcon />
      {message}
    </div>
  );
}
