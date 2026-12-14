// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FilterPills, ListRow, ListTable, PersonCell, SearchInput, SortTh, StatusTag } from "./index";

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

describe("ListRow", () => {
  const table = (opens?: boolean) => {
    const opened = vi.fn((e: Event) => e.preventDefault());
    const pressed = vi.fn();
    render(
      <ListTable head={<th>Name</th>}>
        <ListRow opens={opens}>
          <td>
            <a href="/people/1">Kari</a>
          </td>
          <td>Worker</td>
          <td>
            <button type="button" onClick={pressed}>
              Send again
            </button>
          </td>
        </ListRow>
      </ListTable>,
    );
    screen.getByRole("link").addEventListener("click", opened);
    return { opened, pressed };
  };

  it("opens its link when clicked anywhere, once", () => {
    const { opened } = table();
    fireEvent.click(screen.getByText("Worker"));
    expect(opened).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("link"));
    expect(opened).toHaveBeenCalledTimes(2);
  });

  it("keeps Ctrl, so the link opens in a new tab", () => {
    const { opened } = table();
    fireEvent.click(screen.getByText("Worker"), { ctrlKey: true });
    expect(opened.mock.calls[0][0]).toMatchObject({ ctrlKey: true });
  });

  it("leaves its own buttons alone", () => {
    const { opened, pressed } = table();
    fireEvent.click(screen.getByRole("button"));
    expect(pressed).toHaveBeenCalledOnce();
    expect(opened).not.toHaveBeenCalled();
  });

  it("doesn't open, or look like it does, when told not to", () => {
    const { opened } = table(false);
    const row = screen.getByText("Worker").closest("tr");
    fireEvent.click(screen.getByText("Worker"));
    expect(opened).not.toHaveBeenCalled();
    expect(row?.className).not.toContain("cursor-pointer");
  });
});

describe("ListTable", () => {
  it("says under the header when there's nothing to show", () => {
    render(<ListTable head={<th>Name</th>} empty="No one matches." />);
    expect(screen.getByRole("columnheader")).toBeTruthy();
    expect(screen.getByText("No one matches.")).toBeTruthy();
  });
});

describe("PersonCell", () => {
  it("shows the name over the email, or only the email while there's no name", () => {
    const { container, rerender } = render(<PersonCell name="Åse Berg" email="aase@example.no" />);
    expect(container.textContent).toBe("ÅÅse Bergaase@example.no");
    rerender(<PersonCell name="" email="aase@example.no" />);
    expect(container.textContent).toBe("Aaase@example.no");
  });
});

describe("StatusTag", () => {
  it("is the status with a dot before it", () => {
    const { container } = render(<StatusTag tone="red">Rejected</StatusTag>);
    expect(container.textContent).toBe("Rejected");
    expect(container.querySelector("[aria-hidden]")).toBeTruthy();
  });
});
