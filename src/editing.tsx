"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { bigButtonClass, bigGhostButtonClass } from "./buttons";
import { PencilIcon } from "./icons";
import { IconButton } from "./page";

// A page with one Edit button for the whole page (a person, a contract…): it opens every section's fields at once,
// inside one form. A bar at the bottom of the screen shows Done until something has changed, then Save and Cancel.
// Each open section adds a hidden "sec" field naming it, so the save action knows which parts are on the form
// (fd.getAll("sec")). Cancel closes the fields and drops what was typed.

function snapshot(form: HTMLFormElement): string {
  const out: string[] = [];
  for (const [k, v] of new FormData(form)) {
    if (typeof v === "string") {
      if (v !== "") out.push(`${k}=${v}`);
    } else if (v.size > 0) out.push(`${k}=file:${v.name}:${v.size}`);
  }
  return out.join("\n");
}

/**
 * Whether a form has changed since it opened, so Save and Cancel only show once there is something to save. The form's
 * values (FormData, with fields joined to it by form="…") are compared with a copy taken when it opened; empty values
 * are left out, so a field typed in and cleared again isn't a change. Checked after typing, ticking and clicking, and
 * when a hidden input's value is set by script (a date picker). A page opened again after a failed save (?error=…)
 * counts as changed from the start, as FormRestore put the typed values back.
 *
 * `findForm`: the form to watch. `on`: watch only while true; a new copy is taken each time it turns on, and each time
 * `restart` changes (e.g. the address after a save).
 */
export function useFormDirty(findForm: () => HTMLFormElement | null, on = true, restart?: string): boolean {
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!on) return;
    const form = findForm();
    if (!form) return;
    const failedSave = new URLSearchParams(window.location.search).has("error");
    let base: string | null = null;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (base === null) return;
        setDirty(failedSave || snapshot(form) !== base);
      });
    };
    // The copy is taken once the fields have rendered (two frames: rows and pickers mount in effects).
    const start = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        base = snapshot(form);
        setDirty(failedSave);
      }),
    );
    const mine = (e: Event) => {
      const t = e.target as (Element & { form?: HTMLFormElement | null }) | null;
      if (t && (t.form === form || form.contains(t))) check();
    };
    const events = ["input", "change", "click", "keyup"] as const;
    for (const ev of events) document.addEventListener(ev, mine, true);
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["value", "hidden"], childList: true });
    return () => {
      cancelAnimationFrame(start);
      cancelAnimationFrame(frame);
      for (const ev of events) document.removeEventListener(ev, mine, true);
      observer.disconnect();
      setDirty(false);
    };
    // findForm is a lookup, not a value: watching starts over only when `on` or `restart` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, restart]);
  return on && dirty;
}

type Ctx = { editing: boolean; close: () => void; open: () => void; dirty: boolean };
const EditCtx = createContext<Ctx | null>(null);

export type SectionsFormProps = {
  action: (fd: FormData) => void | Promise<void>;
  /**
   * The page's query string (e.g. useSearchParams().toString()). The page stays mounted across a save's redirect, so
   * the address says what comes next: ?edit (also a failed save, with ?error) opens the fields, ?saved closes them.
   */
  search?: string;
  /** Sections open for editing from the start (any id opens all of them). */
  initialOpen?: string[];
  /**
   * For a page that has nothing to show read-only (a new record): Done and Cancel call this (e.g. go back to the list)
   * instead of closing the fields.
   */
  onClose?: () => void;
  id?: string;
  className?: string;
  /** The page's heading, with EditPageButton in it, above the form. */
  header?: ReactNode;
  children: ReactNode;
};

/** The page's one form. Put EditableSections and one SectionsSaveBar inside it, EditPageButton in `header`. */
export function SectionsForm({ action, search = "", initialOpen = [], onClose, id, className, header, children }: SectionsFormProps) {
  const [editing, setEditing] = useState(initialOpen.length > 0);
  const [seen, setSeen] = useState(search);
  if (search !== seen) {
    setSeen(search);
    const p = new URLSearchParams(search);
    if (p.has("edit")) setEditing(true);
    else if (p.has("saved")) setEditing(false);
  }
  const form = useRef<HTMLFormElement>(null);
  const dirty = useFormDirty(() => form.current, editing, search);
  const close = onClose ?? (() => setEditing(false));
  return (
    <EditCtx.Provider value={{ editing, close, open: () => setEditing(true), dirty }}>
      {header}
      <form ref={form} id={id} action={action} className={className}>
        {/* Enter in a field presses the form's first submit button: this one (Save), never a Delete button in a section. */}
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>
          Save
        </button>
        {children}
      </form>
    </EditCtx.Provider>
  );
}

function useEdit() {
  const ctx = useContext(EditCtx);
  if (!ctx) throw new Error("EditableSection, EditPageButton and SectionsSaveBar must be inside SectionsForm");
  return ctx;
}

/** Whether the page is being edited, for parts of a section that only show then (or only show when not). */
export function useEditing(): boolean {
  return useEdit().editing;
}

/** The page's Edit button, a pencil (in SectionsForm's `header`): opens every section; gone while editing (the bar has Done). */
export function EditPageButton({ label = "Edit" }: { label?: string }) {
  const { editing, open } = useEdit();
  if (editing) return null;
  return (
    <IconButton label={label} primary onClick={open}>
      <PencilIcon />
    </IconButton>
  );
}

/** A block of the page: `view` normally, `fields` while editing. `aside` sits at its top right. No title: no heading. */
export function EditableSection({
  id,
  title,
  view,
  fields,
  aside,
  form,
}: {
  id: string;
  title?: string;
  view: ReactNode;
  fields: ReactNode;
  aside?: ReactNode;
  /** The form's id, for a section placed outside it. */
  form?: string;
}) {
  const { editing } = useEdit();
  return (
    <section className="flex min-w-0 flex-col gap-4">
      {(title || aside) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2>{title}</h2>}
          {aside && <div className="flex flex-wrap items-center gap-3">{aside}</div>}
        </div>
      )}
      {editing ? (
        <>
          <input type="hidden" name="sec" value={id} form={form} />
          {fields}
        </>
      ) : (
        view
      )}
    </section>
  );
}

const SAVE_BAR_LABELS = { save: "Save", cancel: "Cancel", done: "Done" };

/**
 * The bar fixed to the bottom of the screen while editing: Done until something has changed, then Save and Cancel. It
 * starts right of the dashboard sidebar (DashboardFrame's --sidebar-width), and the page gets room at the bottom so
 * nothing hides under it. `innerClassName`: the row of buttons, e.g. the app's page width so their edges line up.
 * `labels`: the buttons' words, for a page in another language.
 */
export function SectionsSaveBar({ innerClassName = "px-4", labels = SAVE_BAR_LABELS }: { innerClassName?: string; labels?: typeof SAVE_BAR_LABELS }) {
  const { editing, close, dirty } = useEdit();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!editing || !el) return;
    const body = document.body;
    const before = body.style.paddingBottom;
    const fit = () => (body.style.paddingBottom = `${el.offsetHeight + 24}px`);
    fit();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      body.style.paddingBottom = before;
    };
  }, [editing]);

  if (!editing) return null;
  return (
    <div
      ref={bar}
      className="fixed right-0 bottom-0 left-0 z-20 bg-white/95 shadow-[0_-2px_8px_rgba(0,0,0,0.06)] backdrop-blur lg:left-[var(--sidebar-width,0px)]"
    >
      <div className={`flex flex-wrap items-center gap-3 py-3 ${innerClassName}`}>
        {dirty ? (
          <>
            <button className={bigButtonClass}>{labels.save}</button>
            <button type="button" className={bigGhostButtonClass} onClick={close}>
              {labels.cancel}
            </button>
          </>
        ) : (
          <button type="button" className={bigGhostButtonClass} onClick={close}>
            {labels.done}
          </button>
        )}
      </div>
    </div>
  );
}
