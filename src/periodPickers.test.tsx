// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { MonthPicker, RESTORE_VALUE, WeekInput } from "./index";

afterEach(cleanup);

const input = (c: HTMLElement, name: string) => c.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;

describe("WeekInput", () => {
  it("picks a whole week from any day, and posts its Monday and Sunday", () => {
    const { container } = render(<WeekInput fromName="from" toName="to" openMonth="2026-10" />);
    fireEvent.click(screen.getByRole("button", { name: "Pick a week in the calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /^Week 43 · / }));
    expect(input(container, "from").value).toBe("2026-10-19");
    expect(input(container, "to").value).toBe("2026-10-25");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("reads a typed week number on Enter, near the open month", () => {
    const { container } = render(<WeekInput fromName="from" toName="to" openMonth="2026-10" />);
    const box = screen.getByRole("textbox", { name: "Week" });
    expect(box.getAttribute("placeholder")).toBeNull();
    fireEvent.change(box, { target: { value: "44" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(input(container, "from").value).toBe("2026-10-26");
    fireEvent.change(box, { target: { value: "abc" } });
    fireEvent.blur(box);
    expect(screen.getByText("Not a week number")).toBeTruthy();
  });

  it("a required week stops the form while empty (the check isn't skipped), and a restore puts it back", () => {
    const { container } = render(<WeekInput fromName="from" toName="to" required />);
    const from = input(container, "from");
    expect(from.readOnly).toBe(false);
    expect(from.checkValidity()).toBe(false);
    act(() => {
      from.dispatchEvent(new CustomEvent(RESTORE_VALUE, { detail: "2026-10-21" }));
    });
    expect(from.value).toBe("2026-10-19");
    expect(input(container, "to").value).toBe("2026-10-25");
  });
});

function Month({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <MonthPicker value={value} onChange={setValue} />
      <output>{value}</output>
    </>
  );
}

describe("MonthPicker", () => {
  it("steps with the arrows across a year", () => {
    render(<Month initial="2026-12" />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("status").textContent).toBe("2027-01");
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("status").textContent).toBe("2026-11");
  });

  it("picks a month of another year in the calendar", () => {
    render(<Month initial="2026-10" />);
    fireEvent.click(screen.getByRole("button", { name: "Oct 2026" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous year" }));
    fireEvent.click(screen.getByRole("button", { name: "Mar" }));
    expect(screen.getByRole("status").textContent).toBe("2025-03");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
