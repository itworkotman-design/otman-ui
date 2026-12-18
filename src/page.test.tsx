// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BackLink, FORM_RESTORED, FormError, FormRestore, IconButton, PageHeader, ReadField, RemoveRow, SectionWithAdd, Toast } from "./index";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  sessionStorage.clear();
});

describe("PageHeader and BackLink", () => {
  it("draws the back link with the app's own link component", () => {
    render(
      <PageHeader
        title="Contract"
        back={<BackLink href="/types" label="Worker types" renderLink={({ href, className, children }) => <a data-own href={href} className={className}>{children}</a>} />}
      >
        <button>Edit</button>
      </PageHeader>,
    );
    const link = screen.getByRole("link", { name: "← Worker types" });
    expect(link.getAttribute("href")).toBe("/types");
    expect(link.hasAttribute("data-own")).toBe(true);
    expect(screen.getByRole("heading", { level: 1, name: "Contract" })).toBeTruthy();
  });
});

describe("FormError", () => {
  it("shows nothing without an error", () => {
    const { container } = render(<FormError />);
    expect(container.textContent).toBe("");
  });
});

describe("ReadField", () => {
  it("keeps its box the same height when empty", () => {
    render(<ReadField label="Phone" value="" />);
    expect(screen.getByText("Phone").nextElementSibling?.textContent).toBe(" ");
  });
});

describe("RemoveRow", () => {
  it("hides its row at once and marks it for deletion on save", () => {
    const { container } = render(
      <ul>
        <li>
          <input name="name" required defaultValue="Worker" />
          <RemoveRow name="remove_1" />
        </li>
      </ul>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(container.querySelector("li")?.hidden).toBe(true);
    expect((container.querySelector('input[name="remove_1"]') as HTMLInputElement).value).toBe("on");
    expect((container.querySelector('input[name="name"]') as HTMLInputElement).required).toBe(false);
  });
});

describe("IconButton", () => {
  it("is its icon, with the action's name as tooltip and for screen readers, and never submits unless asked to", () => {
    const onClick = vi.fn();
    render(
      <IconButton label="Send again" onClick={onClick}>
        <svg />
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Send again" }) as HTMLButtonElement;
    expect([button.textContent, button.title, button.type]).toEqual(["", "Send again", "button"]);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("SectionWithAdd", () => {
  it("opens its panel with the add button and closes it again", () => {
    render(
      <SectionWithAdd title="Worker types" add="Add type" panel={<p>panel</p>}>
        <p>list</p>
      </SectionWithAdd>,
    );
    expect(screen.getByText("panel").parentElement?.hidden).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Add type" }));
    expect(screen.getByText("panel").parentElement?.hidden).toBe(false);
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.textContent).toBe("");
    fireEvent.click(close);
    expect(screen.getByText("panel").parentElement?.hidden).toBe(true);
  });

  it("tells the page when its panel is closed, so the page can forget what the panel showed (a failed save's error)", () => {
    const onClose = vi.fn();
    render(<SectionWithAdd title="Worker types" add="Add type" panel={<p>panel</p>} defaultOpen onClose={onClose} />);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText("panel").parentElement?.hidden).toBe(true);
  });

  it("opens when a failed save puts its form back", () => {
    render(<SectionWithAdd title="Worker types" add="Add type" panel={<form aria-label="add"><input name="name" /></form>} />);
    act(() => {
      screen.getByRole("form", { name: "add", hidden: true }).dispatchEvent(new Event(FORM_RESTORED, { bubbles: true }));
    });
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });
});

describe("Toast", () => {
  it("shows the message without moving in, then goes, and takes its parameter out of the address", () => {
    vi.useFakeTimers();
    window.history.replaceState(null, "", "/types?saved=1&x=2");
    render(<Toast message="Saved" clearParam="saved" />);
    const toast = screen.getByRole("status");
    expect(toast.textContent).toBe("Saved");
    expect(toast.className).not.toMatch(/transition|translate/);
    expect(window.location.search).toBe("?x=2");
    act(() => vi.advanceTimersByTime(2600));
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("FormRestore", () => {
  it("puts back what was typed when the next page shows an error", async () => {
    const { rerender } = render(
      <>
        <FormRestore pathname="/types" search="" />
        <form aria-label="add" onSubmit={() => {}}>
          <input aria-label="Name" name="name" defaultValue="" />
        </form>
      </>,
    );
    const name = screen.getByLabelText("Name") as HTMLInputElement;
    name.value = "Installer";
    fireEvent.submit(screen.getByRole("form", { name: "add" }));
    name.value = "";

    rerender(
      <>
        <FormRestore pathname="/types" search="error=Name+is+taken" />
        <form aria-label="add">
          <input aria-label="Name" name="name" defaultValue="" />
        </form>
      </>,
    );
    await act(() => new Promise((r) => setTimeout(r, 30)));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Installer");
  });

  it("does so for a form with a server action, whose submit React stops to send it itself", async () => {
    const page = (search: string) => (
      <>
        <FormRestore pathname="/types" search={search} />
        <form aria-label="add" action={async () => {}}>
          <input aria-label="Name" name="name" defaultValue="" />
          <input aria-label="Password" name="password" type="password" />
        </form>
      </>
    );
    const { rerender } = render(page(""));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Installer" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    await act(async () => void fireEvent.submit(screen.getByRole("form", { name: "add" })));
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("secret");
    // React empties the form once its action is done.
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("");

    rerender(page("error=Name+is+taken"));
    await act(() => new Promise((r) => setTimeout(r, 30)));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Installer");
  });

  it("does so after a full page load too, once (React's StrictMode runs effects twice)", async () => {
    const page = (search: string) => (
      <StrictMode>
        <FormRestore pathname="/types" search={search} />
        <form aria-label="add" onSubmit={(e) => e.preventDefault()}>
          <input aria-label="Name" name="name" defaultValue="" />
        </form>
      </StrictMode>
    );
    const { unmount } = render(page(""));
    (screen.getByLabelText("Name") as HTMLInputElement).value = "Installer";
    fireEvent.submit(screen.getByRole("form", { name: "add" }));
    unmount();

    const first = render(page("error=Name+is+taken"));
    await act(() => new Promise((r) => setTimeout(r, 30)));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Installer");
    first.unmount();

    render(page("error=Name+is+taken"));
    await act(() => new Promise((r) => setTimeout(r, 30)));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("");
  });
});
