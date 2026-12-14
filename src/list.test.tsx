// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FilterPills, SearchInput, SortTh } from "./index";

afterEach(cleanup);

const inTable = (th: React.ReactNode) => (
  <table>
    <thead>
      <tr>{th}</tr>
    </thead>
  </table>
);

describe("SortTh", () => {
  it("shows an arrow only for a sort someone picked, and says the order to screen readers", () => {
    const onSort = vi.fn();
    const { rerender } = render(inTable(<SortTh label="Name" active dir="asc" onSort={onSort} />));
    const header = () => screen.getByRole("columnheader");
    expect(header().getAttribute("aria-sort")).toBe("ascending");
    expect(header().textContent).toBe("Name↑");
    fireEvent.click(screen.getByRole("button", { name: /Name/ }));
    expect(onSort).toHaveBeenCalledOnce();

    rerender(inTable(<SortTh label="Name" active implied dir="desc" onSort={onSort} />));
    expect(header().getAttribute("aria-sort")).toBe("descending");
    expect(header().textContent).not.toContain("↓");
    rerender(inTable(<SortTh label="Name" active={false} dir="desc" onSort={onSort} />));
    expect(header().hasAttribute("aria-sort")).toBe(false);
  });

  it("can be a link, drawn with the app's own link component", () => {
    render(
      inTable(
        <SortTh label="Name" active={false} dir="asc" href="?sort=name" renderLink={({ href, className, children }) => <a data-own href={href} className={className}>{children}</a>} />,
      ),
    );
    expect(screen.getByRole("link", { name: /Name/ }).getAttribute("href")).toBe("?sort=name");
  });
});

describe("SearchInput", () => {
  it("is a search field named by its label, without a placeholder", () => {
    const onChange = vi.fn();
    render(<SearchInput label="Search people" value="" onChange={onChange} />);
    const input = screen.getByRole("searchbox", { name: "Search people" });
    expect(input.hasAttribute("placeholder")).toBe(false);
    fireEvent.change(input, { target: { value: "kari" } });
    expect(onChange).toHaveBeenCalledWith("kari");
  });

  it("never submits a form it's in with Enter", () => {
    render(<SearchInput label="Search" value="" onChange={() => {}} />);
    expect(fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" })).toBe(false);
    expect(fireEvent.keyDown(screen.getByRole("searchbox"), { key: "a" })).toBe(true);
  });
});

describe("FilterPills", () => {
  it("shows each choice with its count and marks the picked one", () => {
    const onPick = vi.fn();
    render(
      <FilterPills
        label="Filter by status"
        picked="all"
        onPick={onPick}
        choices={[
          { key: "all", label: "All", count: 3 },
          { key: "review", label: "To review", count: 1, tone: "amber" },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Filter by status" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "All 3" }).getAttribute("aria-pressed")).toBe("true");
    const review = screen.getByRole("button", { name: "To review 1" });
    expect(review.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(review);
    expect(onPick).toHaveBeenCalledWith("review");
  });
});
