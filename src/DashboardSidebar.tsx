"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * The Otman dashboard's left sidebar, shared by every app shown inside the dashboard (OTman itself, and apps served
 * under its address such as OtmanOnboarding). It only draws: which links a person sees comes from OTman
 * (buildSidebarNav there, served to other apps by GET /api/dashboard/sidebar), so every app shows the same menu.
 */

export type SidebarIcon = "home" | "booking" | "browser" | "folderOpen" | "calculator" | "userPlus";

export type SidebarLink = {
  type: "link";
  /** The full path on Otman's address, e.g. "/dashboard/users" or "/dashboard/onboarding". */
  href: string;
  label: string;
  /** Which app serves the page ("otman", "onboarding"…). Only the current app's own links navigate in place. */
  app: string;
  icon?: SidebarIcon;
  /** Active only on exactly this path, not on the pages under it (e.g. Home at /dashboard). */
  exact?: boolean;
  /** Opens in a new tab (e.g. the accounting app). */
  newTab?: boolean;
};

/** Links folded under one toggle, e.g. "All orders". Open while you're on one of its pages. */
export type SidebarGroup = { type: "group"; label: string; items: SidebarLink[] };

export type SidebarSection = { id: string; title: string; icon?: SidebarIcon; items: (SidebarLink | SidebarGroup)[] };

export type SidebarNav = SidebarSection[];

export type SidebarUser = { name: string; logoUrl: string | null; color: string | null };

/** How the app draws a link to one of its own pages, e.g. with next/link. */
export type SidebarRenderLink = (props: { href: string; className: string; onClick: () => void; children: ReactNode }) => ReactNode;

export type DashboardSidebarProps = {
  /** null while it's still loading: the sidebar shows no links yet. */
  nav: SidebarNav | null;
  /** The app drawing the sidebar: its own links use renderLink, other apps' links are plain links. */
  app: string;
  /** The full path on Otman's address (include the app's basePath). */
  pathname: string;
  user: SidebarUser | null;
  open: boolean;
  width: number | string;
  onOpenChange: (open: boolean) => void;
  /**
   * Set on the phone menu (not the desktop rail): stops the page behind it scrolling while it's open, and closes it
   * after a tap on one of the app's own links.
   */
  lockBodyScrollWhenOpen?: boolean;
  renderLink?: SidebarRenderLink;
  /** The app's own buttons under the links (language, log out…). Use sidebarLinkBaseClass for their look. */
  footer?: ReactNode;
  /** Defaults to Otman's logo, which OTman serves at /LogoSVG.svg for every app on its address. */
  logoSrc?: string;
};

// The landscape rules OTman's globals.css calls text-weird-landscape / padding-weird-landscape (short, wide screens
// like a laptop with the browser zoomed), written out so the sidebar looks the same in apps without those classes.
const TEXT_LANDSCAPE = "[@media(orientation:landscape)_and_(max-height:800px)_and_(min-width:900px)]:text-[clamp(0.2rem,1.6vh,1rem)]!";
const PADDING_LANDSCAPE = "[@media(orientation:landscape)_and_(max-height:800px)_and_(min-width:900px)]:py-1!";

// OTman's fonts (its globals.css: Inter for headings, Geist first for links and buttons), set here so the sidebar
// looks the same in apps whose base styles differ. Neither is loaded as a web font: each shows where it's installed.
const HEADING_FONT = "font-[family-name:Inter,system-ui,-apple-system,'Segoe_UI',Roboto,Arial,sans-serif]";
const LINK_FONT = "font-[family-name:geist,Inter,system-ui,-apple-system,'Segoe_UI',Roboto,Arial,sans-serif]";

/** The look of every sidebar row, for an app's footer buttons. */
export const sidebarLinkBaseClass = `flex w-full text-base md:text-sm font-[500] ${LINK_FONT} px-2 py-3 md:py-2.5 rounded-lg mb-2 transition-colors text-textColorSecond text-left`;

/** For a footer row's inner text, so it shrinks on short landscape screens like the links. */
export const sidebarLandscapeTextClass = TEXT_LANDSCAPE;

const ICONS: Record<SidebarIcon | "sidebarOpen" | "sidebarClose" | "hamburger", [string, string?]> = {
  home: ["m4 12 8-8 8 8M6 10.5V19a1 1 0 0 0 1 1h3v-3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3h3a1 1 0 0 0 1-1v-8.5"],
  booking: [
    "M13 7h6l2 4m-8-4v8m0-8V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v9h2m8 0H9m4 0h2m4 0h2v-4m0 0h-5m3.5 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm-10 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  ],
  sidebarOpen: [
    "M8.99994 10 7 11.9999l1.99994 2M12 5v14M5 4h14c.5523 0 1 .44772 1 1v14c0 .5523-.4477 1-1 1H5c-.55228 0-1-.4477-1-1V5c0-.55228.44772-1 1-1Z",
  ],
  sidebarClose: [
    "m7 10 1.99994 1.9999-1.99994 2M12 5v14M5 4h14c.5523 0 1 .44772 1 1v14c0 .5523-.4477 1-1 1H5c-.55228 0-1-.4477-1-1V5c0-.55228.44772-1 1-1Z",
  ],
  hamburger: ["M5 7h14M5 12h14M5 17h14"],
  browser: ["M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z", "M4 8h16M7.5 5.5h.01M10.5 5.5h.01"],
  folderOpen: [
    "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
  ],
  calculator: [
    "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 6h6v3H9V6Zm0 7h.01M12 13h.01M15 13h.01M9 16h.01M12 16h.01M15 16h.01",
  ],
  userPlus: ["M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 8v6M16 11h6"],
};

function Icon({ name, className = "mr-2 h-[24] w-[24] shrink-0" }: { name: keyof typeof ICONS; className?: string }) {
  const [path, path2] = ICONS[name];
  return (
    <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d={path} />
      {path2 && <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d={path2} />}
    </svg>
  );
}

/** A path matches a link on the link itself and, unless it's exact, on the pages under it (a "/" boundary, so
 * /dashboard/website-orders isn't under /dashboard/website). */
export function isSidebarLinkActive(link: Pick<SidebarLink, "href" | "exact">, pathname: string): boolean {
  if (pathname === link.href) return true;
  return !link.exact && pathname.startsWith(`${link.href}/`);
}

const plainLink: SidebarRenderLink = ({ href, className, onClick, children }) => (
  <a href={href} className={className} onClick={onClick}>
    {children}
  </a>
);

function activeGroupLabels(nav: SidebarNav | null, pathname: string): string[] {
  return (nav ?? []).flatMap((section) =>
    section.items.filter((item): item is SidebarGroup => item.type === "group" && item.items.some((l) => isSidebarLinkActive(l, pathname))).map((g) => g.label),
  );
}

export function DashboardSidebar({
  nav,
  app,
  pathname,
  user,
  open,
  width,
  onOpenChange,
  lockBodyScrollWhenOpen,
  renderLink = plainLink,
  footer,
  logoSrc = "/LogoSVG.svg",
}: DashboardSidebarProps) {
  // A group opens when you arrive on one of its pages (a new path, or the nav arriving), but a manual close is kept
  // for as long as you stay on that page. Adjusted during render (React's pattern for state derived from props).
  const activeKey = `${pathname}|${activeGroupLabels(nav, pathname).join("|")}`;
  const [openGroups, setOpenGroups] = useState<string[]>(() => activeGroupLabels(nav, pathname));
  const [prevActiveKey, setPrevActiveKey] = useState(activeKey);
  if (activeKey !== prevActiveKey) {
    setPrevActiveKey(activeKey);
    const active = activeGroupLabels(nav, pathname);
    if (active.some((label) => !openGroups.includes(label))) {
      setOpenGroups([...new Set([...openGroups, ...active])]);
    }
  }

  useEffect(() => {
    if (!lockBodyScrollWhenOpen || !open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, lockBodyScrollWhenOpen]);

  // The desktop rail stays where it is; the phone menu closes once you've picked one of the app's own pages (pages
  // in other apps load in full anyway).
  const closePhoneMenu = () => {
    if (lockBodyScrollWhenOpen) onOpenChange(false);
  };

  const linkClass = (active: boolean) =>
    `${sidebarLinkBaseClass} ${active ? "bg-linePrimary text-textcolor" : "bg-transparent hover:bg-linePrimary"}`;

  const drawLink = (link: SidebarLink, extraClass = "") => {
    const className = `${linkClass(isSidebarLinkActive(link, pathname))}${extraClass ? ` ${extraClass}` : ""}`;
    const children = link.icon ? (
      <div className={`flex items-center flex-row gap-2 w-full ${TEXT_LANDSCAPE}`}>
        <Icon name={link.icon} />
        {link.label}
      </div>
    ) : (
      link.label
    );

    if (link.newTab) {
      return (
        <a key={link.href} href={link.href} target="_blank" rel="noopener" className={className}>
          {children}
        </a>
      );
    }
    if (link.app !== app) {
      return (
        <a key={link.href} href={link.href} className={className}>
          {children}
        </a>
      );
    }
    return <Fragment key={link.href}>{renderLink({ href: link.href, className, onClick: closePhoneMenu, children })}</Fragment>;
  };

  const drawGroup = (group: SidebarGroup) => {
    const isOpen = openGroups.includes(group.label);
    return (
      <Fragment key={`group:${group.label}`}>
        <button
          type="button"
          onClick={() => setOpenGroups(isOpen ? openGroups.filter((l) => l !== group.label) : [...openGroups, group.label])}
          aria-expanded={isOpen}
          className={`${linkClass(false)} flex cursor-pointer items-center justify-between`}
        >
          <span>{group.label}</span>
          <span>{isOpen ? "▾" : "▸"}</span>
        </button>
        {isOpen && group.items.map((link) => drawLink(link, "ml-3"))}
      </Fragment>
    );
  };

  return (
    <div
      style={{ width }}
      className={`w-full bg-white max-h-dvh overflow-y-auto overscroll-contain lg:h-full lg:max-h-none lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:bg-linePrimary ${open ? "min-h-dvh" : "lg:w-10"}`}
    >
      <div className="relative flex h-[60] items-center px-4 lg:h-auto lg:py-4">
        {/* Logo: always visible on phones, centred in the bar and filling its height, so it shows while the menu is closed */}
        <img src={logoSrc} alt="Logo" width={96} height={40} className="absolute left-1/2 h-full w-auto -translate-x-1/2 lg:hidden" />

        {/* Desktop toggle */}
        <button type="button" onClick={() => onOpenChange(!open)} className="ml-auto hidden cursor-pointer px-2 hover:text-textcolor lg:block">
          <Icon name={open ? "sidebarOpen" : "sidebarClose"} />
        </button>

        {/* Phone toggle */}
        <button type="button" onClick={() => onOpenChange(!open)} className="ml-auto cursor-pointer hover:text-textcolor lg:hidden">
          <Icon name="hamburger" />
        </button>
      </div>

      <div className={`${open ? "" : "hidden"} pb-10 lg:pb-0`}>
        <div className="hidden justify-center lg:flex">
          <img src={logoSrc} alt="Logo" width={116} height={50} className="h-auto w-full max-w-[200]" />
        </div>

        <div className={`px-4 ${PADDING_LANDSCAPE}`}>
          {/* min-h-8 matches the logo's h-8, so the row has its final height before the person has loaded, and the
              links below don't jump when it does. */}
          <div className={`mt-6 flex  border-lineSecondary px-2 py-1 pb-4 ${PADDING_LANDSCAPE}`}>
            <div className="mx-auto flex min-h-8 max-w-full flex-wrap items-center justify-center gap-2 text-center">
              {user?.logoUrl ? <img src={user.logoUrl} alt={`${user.name} logo`} className="h-8 w-8 shrink-0 object-contain" /> : null}
              <h1 className={`wrap-break-word text-base font-medium text-logoblue ${HEADING_FONT} ${TEXT_LANDSCAPE}`} style={user?.color ? { color: user.color } : undefined}>
                {user?.name ?? ""}
              </h1>
            </div>
          </div>

          {(nav ?? []).map((section) => (
            <Fragment key={section.id}>
              <h1
                className={`flex items-center gap-2 text-left mt-6 border-b border-lineSecondary px-2 py-1 text-sm font-semibold text-textColorSecond ${HEADING_FONT} ${TEXT_LANDSCAPE} ${PADDING_LANDSCAPE}`}
              >
                {section.icon && <Icon name={section.icon} className="h-4 w-4 shrink-0" />}
                {section.title}
              </h1>
              {section.items.map((item) => (item.type === "group" ? drawGroup(item) : drawLink(item)))}
            </Fragment>
          ))}

          {footer}
        </div>
      </div>
    </div>
  );
}
