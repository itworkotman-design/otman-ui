import { describe, expect, it } from "vitest";
import { addMonthKey, isoWeek, monthKeyLabel, mondayOfIsoWeek, weekFromText, weekStartIso } from "./calendar";

describe("weeks", () => {
  it("numbers weeks the ISO way", () => {
    expect(isoWeek("2026-10-20")).toEqual({ year: 2026, week: 43 });
    expect(isoWeek("2026-01-01")).toEqual({ year: 2026, week: 1 });
    expect(isoWeek("2027-01-01")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2024-12-30")).toEqual({ year: 2025, week: 1 });
    expect(isoWeek("2026-03-29")).toEqual({ year: 2026, week: 13 });
  });
  it("starts a week on Monday", () => {
    expect(weekStartIso("2026-10-25")).toBe("2026-10-19");
    expect(weekStartIso("2026-10-19")).toBe("2026-10-19");
    expect(weekStartIso("2026-11-01")).toBe("2026-10-26");
  });
  it("finds a week's Monday", () => {
    expect(mondayOfIsoWeek(2026, 43)).toBe("2026-10-19");
    expect(mondayOfIsoWeek(2026, 53)).toBe("2026-12-28");
    expect(mondayOfIsoWeek(2025, 53)).toBeNull();
    expect(mondayOfIsoWeek(2025, 1)).toBe("2024-12-30");
  });
  it("reads a typed week, nearest the month worked in", () => {
    const oct = new Date(2026, 9, 1);
    expect(weekFromText("43", oct)).toBe("2026-10-19");
    expect(weekFromText(" w43 ", oct)).toBe("2026-10-19");
    expect(weekFromText("43/2025", oct)).toBe("2025-10-20");
    expect(weekFromText("2025-W43", oct)).toBe("2025-10-20");
    // 2026 has 53 weeks: week 1 after it starts on 4 Jan 2027.
    expect(weekFromText("1", new Date(2026, 11, 1))).toBe("2027-01-04");
    expect(weekFromText("52", new Date(2027, 0, 1))).toBe("2026-12-21");
    expect(weekFromText("60", oct)).toBeNull();
    expect(weekFromText("abc", oct)).toBeNull();
  });
});

describe("months", () => {
  it("steps across years and names months", () => {
    expect(addMonthKey("2026-12", 1)).toBe("2027-01");
    expect(addMonthKey("2026-01", -1)).toBe("2025-12");
    expect(monthKeyLabel("2026-10", "en", true)).toBe("Oct 2026");
    expect(monthKeyLabel("2026-05", "nb")).toBe("Mai");
  });
});
