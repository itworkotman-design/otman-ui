"use client";

import { useEffect } from "react";
import { RESTORE_VALUE } from "./shared";

// Keeps what was typed when a save fails. A server action reports a problem by redirecting back with ?error=…, and the
// form comes back reset. So every form's fields are kept (sessionStorage) when it's submitted, and put back when the
// page that opens next shows an error.
//
// Fields are matched by name (and order, for repeated names). Values are set as if typed, so components that keep the
// value in state follow. Components that hide fields take part:
// - DateInput: its hidden input has data-restore and listens for RESTORE_VALUE.
// - SectionWithAdd: opens its panel when its form is restored (FORM_RESTORED bubbles from the form).
// - Rows added on the page can listen for RESTORE_NAMES (the saved names) to open themselves.
// Fields marked data-no-restore are left alone.

const KEY = "otman.formRestore";
/** Only a save that failed this recently is put back. */
const MAX_AGE_MS = 60_000;
/** Passes over the page: rows and panels opened by one pass get their fields in the next. */
const PASSES = [0, 50, 150, 400, 800];

export const RESTORE_NAMES = "otman:restore-names";
export const FORM_RESTORED = "otman:form-restored";

type Field = { name: string; type: string; value: string; checked: boolean };
type Saved = { at: number; fields: Field[] };
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isControl = (el: Element): el is Control =>
  el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;

function kept(el: Control): boolean {
  if (!el.name || el.dataset.noRestore !== undefined) return false;
  if (el instanceof HTMLInputElement) {
    if (["file", "submit", "button", "reset", "image", "password"].includes(el.type)) return false;
    if (el.type === "hidden" || el.readOnly) return el.dataset.restore !== undefined;
  }
  return true;
}

function save(form: HTMLFormElement) {
  const fields: Field[] = [];
  for (const el of Array.from(form.elements)) {
    if (!isControl(el) || !kept(el)) continue;
    fields.push({ name: el.name, type: el.type, value: el.value, checked: el instanceof HTMLInputElement ? el.checked : false });
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), fields } satisfies Saved));
  } catch {
    // Storage blocked: nothing is put back.
  }
}

function read(): Saved | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Saved) : null;
    return saved && Date.now() - saved.at < MAX_AGE_MS ? saved : null;
  } catch {
    return null;
  }
}

function forget() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: there's nothing kept.
  }
}

/** Sets a value as if typed or picked, so React's onChange runs for fields kept in state. */
function setValue(el: Control, value: string) {
  if (el.value === value) return;
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** The form on the page with the most of the saved fields' names. */
function bestForm(fields: Field[]): HTMLFormElement | null {
  const names = [...new Set(fields.map((f) => f.name))];
  let best: HTMLFormElement | null = null;
  let score = 0;
  for (const form of Array.from(document.forms)) {
    const has = new Set(Array.from(form.elements).filter(isControl).map((e) => e.name));
    const n = names.filter((name) => has.has(name)).length;
    if (n > score) [best, score] = [form, n];
  }
  return best;
}

function apply(fields: Field[]) {
  const form = bestForm(fields);
  if (!form) return;
  const seen = new Map<string, number>();
  for (const f of fields) {
    const els = Array.from(form.elements).filter(isControl).filter((e) => e.name === f.name).filter(kept);
    if (f.type === "radio") {
      const el = els.find((e) => e.value === f.value) as HTMLInputElement | undefined;
      if (el && f.checked && !el.checked) el.click();
      continue;
    }
    const i = seen.get(f.name) ?? 0;
    seen.set(f.name, i + 1);
    const el = els[i];
    if (!el) continue;
    if (el instanceof HTMLInputElement && el.type === "checkbox") {
      if (el.checked !== f.checked && !el.disabled) el.click();
    } else if (el.dataset.restore !== undefined) {
      if (el.value !== f.value) el.dispatchEvent(new CustomEvent(RESTORE_VALUE, { detail: f.value }));
    } else {
      setValue(el, f.value);
    }
  }
  form.dispatchEvent(new Event(FORM_RESTORED, { bubbles: true }));
}

/**
 * Mounted once in the app's layout. `pathname` and `search`: the current address (in Next.js usePathname() and
 * useSearchParams().toString()), so it runs again after each navigation.
 */
export function FormRestore({ pathname, search }: { pathname: string; search: string }) {
  useEffect(() => {
    const onSubmit = (e: SubmitEvent) => {
      if (e.target instanceof HTMLFormElement) save(e.target);
    };
    // Also when the submit was prevented: React does that for every form with a server action, to send it itself.
    document.addEventListener("submit", onSubmit);
    return () => document.removeEventListener("submit", onSubmit);
  }, []);

  useEffect(() => {
    if (!new URLSearchParams(search).has("error")) return;
    const saved = read();
    if (!saved) return;
    const names = saved.fields.map((f) => f.name);
    const timers = PASSES.map((ms) =>
      window.setTimeout(() => {
        // Put back once. Not removed before this: in development React runs this effect, stops it, and runs it again.
        forget();
        window.dispatchEvent(new CustomEvent(RESTORE_NAMES, { detail: names }));
        apply(saved.fields);
      }, ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [pathname, search]);

  return null;
}
