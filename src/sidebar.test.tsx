// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { DashboardFrame, DashboardSidebar, type SidebarNav, type SidebarRenderLink } from "./index";

afterEach(cleanup);

const nav: SidebarNav = [
  {
    id: "general",
    title: "General",
    icon: "home",
    items: [
      { type: "link", app: "otman", href: "/dashboard", label: "Home", exact: true },
      { type: "link", app: "otman", href: "/dashboard/users", label: "User management" },
    ],
  },
  {
    id: "booking",
    title: "Booking app",
    icon: "booking",
    items: [
      {
        type: "group",
        label: "All orders",
        items: [
          { type: "link", app: "otman", href: "/dashboard/booking", label: "Main orders", exact: true },
          { type: "link", app: "otman", href: "/dashboard/website-orders", label: "Website orders" },
        ],
      },
      { type: "link", app: "otman", href: "/dashboard/booking/create", label: "Create order" },
    ],
  },
  {
    id: "others",
    title: "Others",
    items: [
      { type: "link", app: "onboarding", href: "/dashboard/onboarding", label: "Onboarding", icon: "userPlus" },
      { type: "link", app: "otman", href: "/api/integrations/accounting/sso", label: "Accounting", icon: "calculator", newTab: true },
    ],
  },
];

// A stand-in for next/link: marks the links the app navigates to itself.
const softLink: SidebarRenderLink = ({ href, className, onClick, children }) => (
  <a href={href} className={className} onClick={onClick} data-soft="yes">
    {children}
  </a>
);

const sidebar = (props: Partial<Parameters<typeof DashboardSidebar>[0]> = {}) =>
  render(
    <DashboardSidebar
      nav={nav}
      app="otman"
      pathname="/dashboard/users"
      user={{ name: "Ola", logoUrl: null, color: "#273097" }}
      open
      width={300}
      onOpenChange={() => {}}
      renderLink={softLink}
      {...props}
    />,
  );

const link = (name: string) => screen.getByRole("link", { name }) as HTMLAnchorElement;

describe("DashboardSidebar", () => {
  it("shows the person, each section's title and its links", () => {
    sidebar();
    expect(screen.getByRole("heading", { name: "Ola" })).toBeTruthy();
    for (const title of ["General", "Booking app", "Others"]) expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    expect(link("Home").getAttribute("href")).toBe("/dashboard");
    expect(link("Create order").getAttribute("href")).toBe("/dashboard/booking/create");
  });

  it("sets its own text size and fonts (Otman's), so it looks the same whatever the app's base styles are", () => {
    sidebar();
    const name = screen.getByRole("heading", { name: "Ola" });
    expect(name.className).toContain("text-base");
    expect(name.className).toContain("font-[family-name:Inter");
    expect(screen.getByRole("heading", { name: "General" }).className).toContain("font-[family-name:Inter");
    expect(link("Home").className).toContain("font-[family-name:geist,Inter");
    expect(screen.getByRole("button", { name: /All orders/ }).className).toContain("font-[family-name:geist,Inter");
  });

  it("marks the page you're on, matching exact links exactly and the rest by path", () => {
    sidebar({ pathname: "/dashboard/users/42" });
    expect(link("User management").className).toContain("bg-linePrimary text-textcolor");
    expect(link("Home").className).toContain("bg-transparent");
  });

  it("lets the app navigate its own links, and loads other apps' pages and new tabs in full", () => {
    sidebar();
    expect(link("Home").dataset.soft).toBe("yes");
    expect(link("Onboarding").dataset.soft).toBeUndefined();
    expect(link("Onboarding").getAttribute("target")).toBeNull();
    expect(link("Accounting").dataset.soft).toBeUndefined();
    expect(link("Accounting").getAttribute("target")).toBe("_blank");
    expect(link("Accounting").getAttribute("rel")).toBe("noopener");
  });

  it("from inside another app, that app's links are its own and the rest load in full", () => {
    sidebar({ app: "onboarding", pathname: "/dashboard/onboarding" });
    expect(link("Onboarding").dataset.soft).toBe("yes");
    expect(link("Onboarding").className).toContain("bg-linePrimary text-textcolor");
    expect(link("Home").dataset.soft).toBeUndefined();
  });

  it("keeps a group closed until you open it, and open while you're on one of its pages", () => {
    sidebar();
    expect(screen.queryByRole("link", { name: "Main orders" })).toBeNull();
    const toggle = screen.getByRole("button", { name: /All orders/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(link("Main orders").getAttribute("href")).toBe("/dashboard/booking");

    cleanup();
    sidebar({ pathname: "/dashboard/website-orders/7" });
    expect(link("Website orders").className).toContain("bg-linePrimary text-textcolor");
  });

  it("opens a group when you navigate into it", () => {
    const { rerender } = sidebar();
    expect(screen.queryByRole("link", { name: "Main orders" })).toBeNull();
    rerender(
      <DashboardSidebar nav={nav} app="otman" pathname="/dashboard/booking" user={null} open width={300} onOpenChange={() => {}} renderLink={softLink} />,
    );
    expect(link("Main orders")).toBeTruthy();
  });

  it("closes the phone menu after a tap on one of the app's own links, but not the desktop rail", () => {
    const onOpenChange = vi.fn();
    sidebar({ onOpenChange, lockBodyScrollWhenOpen: true });
    fireEvent.click(link("Home"));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    cleanup();
    const desktop = vi.fn();
    sidebar({ onOpenChange: desktop });
    fireEvent.click(link("Home"));
    expect(desktop).not.toHaveBeenCalled();
  });

  it("shows no links while the nav is still loading, and the app's own footer", () => {
    sidebar({ nav: null, footer: <button type="button">Log out</button> });
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  });

  it("the toggle opens and closes the sidebar", () => {
    const onOpenChange = vi.fn();
    sidebar({ open: false, onOpenChange });
    fireEvent.click(screen.getAllByRole("button")[0]);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});

describe("DashboardFrame", () => {
  it("puts the page beside a desktop sidebar and under a phone menu, and remembers each one's open state", () => {
    const calls: { open: boolean; width: number | string; lockBodyScrollWhenOpen?: boolean }[] = [];
    const renderSidebar = (placement: { open: boolean; width: number | string; lockBodyScrollWhenOpen?: boolean; onOpenChange: (v: boolean) => void }): ReactNode => {
      calls.push(placement);
      return (
        <button type="button" onClick={() => placement.onOpenChange(!placement.open)}>
          {placement.lockBodyScrollWhenOpen ? "phone" : "desktop"} {placement.open ? "open" : "closed"}
        </button>
      );
    };
    render(<DashboardFrame renderSidebar={renderSidebar}>page content</DashboardFrame>);

    expect(screen.getByText("page content")).toBeTruthy();
    expect(screen.getByRole("button", { name: "desktop open" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "phone closed" })).toBeTruthy();
    expect(calls.find((c) => !c.lockBodyScrollWhenOpen)?.width).toBe(300);

    fireEvent.click(screen.getByRole("button", { name: "desktop open" }));
    expect(screen.getByRole("button", { name: "desktop closed" })).toBeTruthy();
    expect(calls.at(-2)?.width).toBe(50);
  });
});
