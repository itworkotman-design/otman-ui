// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { DateInput, DateRangeInput, DateRangePicker, RESTORE_VALUE, type DateRange } from "./index";

afterEach(cleanup);

// The tests open March 2026, whose grid starts on Monday 23 February: for days 1–22 the first match is in March.
const day = (n: number) => screen.getAllByRole("button", { name: String(n) })[0] as HTMLButtonElement;
const hidden = (container: HTMLElement, name: string) => container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;

function Controlled({ initial, ...props }: { initial: DateRange; openStart?: boolean; openEnd?: boolean }) {
  const [value, setValue] = useState(initial);
  return <DateRangePicker value={value} onChange={setValue} openMonth="2026-03" {...props} />;
}

describe("DateRangePicker", () => {
  it("picks a start, then an end, in one field", () => {
    render(<Controlled initial={{ from: "", to: "" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Select dates/ }));
    fireEvent.click(day(5));
    fireEvent.click(day(12));
    expect(screen.getByRole("button", { name: /05\/03\/2026 – 12\/03\/2026/ })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("swaps the ends when the second day is earlier", () => {
    render(<Controlled initial={{ from: "", to: "" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Select dates/ }));
    fireEvent.click(day(20));
    fireEvent.click(day(3));
    expect(screen.getByRole("button", { name: /03\/03\/2026 – 20\/03\/2026/ })).toBeTruthy();
  });

  it("leaves the end open with No end, and the start open with No start", () => {
    render(<Controlled initial={{ from: "", to: "" }} openStart openEnd />);
    fireEvent.click(screen.getByRole("button", { name: /Select dates/ }));
    fireEvent.click(day(5));
    fireEvent.click(screen.getByRole("button", { name: "No end" }));
    expect(screen.getByRole("button", { name: /05\/03\/2026 – No end/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /05\/03\/2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "No start" }));
    fireEvent.click(day(9));
    expect(screen.getByRole("button", { name: /No start – 09\/03\/2026/ })).toBeTruthy();
  });

  it("offers no open ends unless allowed, and closing half-way changes nothing", () => {
    const onChange = vi.fn();
    render(<DateRangePicker value={{ from: "2026-03-02", to: "2026-03-04" }} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /02\/03\/2026 – 04\/03\/2026/ }));
    expect(screen.queryByRole("button", { name: "No start" })).toBeNull();
    fireEvent.click(day(10));
    expect(screen.queryByRole("button", { name: "No end" })).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("DateRangeInput", () => {
  it("posts both ends under their names, and puts restored values back", () => {
    const { container } = render(<DateRangeInput fromName="validFrom" toName="validTo" defaultFrom="2026-03-02" defaultTo="" openMonth="2026-03" />);
    expect(hidden(container, "validFrom").value).toBe("2026-03-02");
    expect(hidden(container, "validTo").value).toBe("");
    act(() => {
      hidden(container, "validTo").dispatchEvent(new CustomEvent(RESTORE_VALUE, { detail: "2026-03-30" }));
    });
    expect(hidden(container, "validTo").value).toBe("2026-03-30");
  });

  it("a required start stops the form while empty", () => {
    const { container } = render(<DateRangeInput fromName="f" toName="t" requireStart />);
    expect(hidden(container, "f").required).toBe(true);
    expect(hidden(container, "f").checkValidity()).toBe(false);
    expect(hidden(container, "t").type).toBe("hidden");
  });
});

describe("DateInput", () => {
  it("still posts its date and hides Today when today can't be picked", () => {
    const { container } = render(<DateInput name="d" defaultValue="2026-03-05" min="2999-01-01" />);
    expect(hidden(container, "d").value).toBe("2026-03-05");
    fireEvent.click(screen.getByRole("button", { name: /05\/03\/2026/ }));
    expect(screen.queryByRole("button", { name: "Today" })).toBeNull();
  });
});

// March 2026's grid starts on Monday 23 February, so the first "10" is 10 March, struck through or not.
const firstDay = (n: number) => screen.getAllByRole("button", { name: String(n) })[0] as HTMLButtonElement;

describe("blocked days and field look", () => {
  it("can't pick a blocked day (e.g. a public holiday), in either picker", () => {
    const blocked = (iso: string) => iso === "2026-03-10";
    render(<DateInput name="d" openMonth="2026-03" isDateBlocked={blocked} />);
    fireEvent.click(screen.getByRole("button", { name: /Select date/ }));
    expect(firstDay(10).disabled).toBe(true);
    expect(firstDay(11).disabled).toBe(false);
    cleanup();
    render(<DateRangeInput fromName="f" toName="t" openMonth="2026-03" isDateBlocked={blocked} />);
    fireEvent.click(screen.getByRole("button", { name: /Select dates/ }));
    expect(firstDay(10).disabled).toBe(true);
  });

  it("fieldClassName replaces the default look; disabled stops it opening", () => {
    render(<DateInput name="d" fieldClassName="my-input" disabled />);
    const trigger = screen.getByRole("button", { name: /Select date/ }) as HTMLButtonElement;
    expect(trigger.className).toContain("my-input");
    expect(trigger.className).not.toContain("border-lineSecondary");
    expect(trigger.disabled).toBe(true);
  });
});

describe("days that can't be picked", () => {
  it("are greyed out (not struck through), with no hover and no hand cursor", () => {
    render(<DateInput name="d" openMonth="2026-03" min="2026-03-10" disabledWeekdays={[0]} />);
    fireEvent.click(screen.getByRole("button", { name: /Select date/ }));
    for (const blocked of [day(9), day(15)]) {
      // 9 March is before min; 15 March is a Sunday.
      expect(blocked.disabled).toBe(true);
      expect(blocked.className).toContain("text-neutral-200");
      expect(blocked.className).toContain("cursor-default");
      expect(blocked.className).not.toContain("line-through");
      expect(blocked.className).not.toContain("hover:");
    }
    expect(day(11).className).toContain("hover:bg-black/5");
  });

  it("public holidays are red on a red background, with a title", () => {
    render(<DateInput name="d" openMonth="2026-03" locale="nb" isHoliday={(iso) => iso === "2026-03-12"} />);
    fireEvent.click(screen.getByRole("button", { name: /Velg dato/ }));
    const holiday = day(12);
    expect(holiday.disabled).toBe(true);
    expect(holiday.className).toContain("bg-red-50");
    expect(holiday.className).toContain("text-red-300");
    expect(holiday.className).not.toContain("hover:");
    expect(holiday.title).toBe("Rød dag");
  });
});

describe("month navigation and footer", () => {
  it("can't go back before min's month or past max's, and opens on min's month when nothing is picked", () => {
    render(<DateInput name="d" min="2999-03-10" max="2999-04-20" />);
    fireEvent.click(screen.getByRole("button", { name: /Select date/ }));
    expect(screen.getByText("March 2999")).toBeTruthy();
    const previous = screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement;
    const next = screen.getByRole("button", { name: "Next" }) as HTMLButtonElement;
    expect(previous.disabled).toBe(true);
    expect(previous.className).toContain("disabled:cursor-default!");
    fireEvent.click(next);
    expect(screen.getByText("April 2999")).toBeTruthy();
    expect(next.disabled).toBe(true);
    expect(previous.disabled).toBe(false);
  });

  it("the range picker stops at min too", () => {
    render(<DateRangeInput fromName="f" toName="t" min="2999-03-10" />);
    fireEvent.click(screen.getByRole("button", { name: /Select dates/ }));
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("draws no footer line when the footer would be empty", () => {
    render(<DateInput name="d" openMonth="2026-03" min="2999-01-01" />);
    fireEvent.click(screen.getByRole("button", { name: /Select date/ }));
    expect(screen.getByRole("dialog").querySelector(".border-t")).toBeNull();
  });

  it("pickable weekend days keep their colour", () => {
    render(<DateInput name="d" openMonth="2026-03" />);
    fireEvent.click(screen.getByRole("button", { name: /Select date/ }));
    // 14 March 2026 is a Saturday, 15 March a Sunday.
    expect(day(14).className).toContain("text-orange-600");
    expect(day(14).className).not.toContain("text-textcolor");
    expect(day(15).className).toContain("text-red-600");
  });
});
