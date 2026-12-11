"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/** Where a sidebar is drawn and its open state: pass these straight on to DashboardSidebar. */
export type SidebarPlacement = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  width: number | string;
  /** Set for the phone menu only. */
  lockBodyScrollWhenOpen?: boolean;
};

export type DashboardFrameProps = {
  /** Called twice: for the desktop rail and for the phone menu, each with its own open state. */
  renderSidebar: (placement: SidebarPlacement) => ReactNode;
  children: ReactNode;
};

const SIDEBAR_OPEN = 300;
const SIDEBAR_CLOSED = 50;

/**
 * The Otman dashboard page frame: on desktop a sidebar fixed on the left (300px, or a 50px rail when closed) with the
 * page beside it, on phones a menu bar fixed at the top that opens the sidebar over the page.
 */
export function DashboardFrame({ renderSidebar, children }: DashboardFrameProps) {
  const [open, setOpen] = useState(true);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const width = open ? SIDEBAR_OPEN : SIDEBAR_CLOSED;

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Desktop sidebar: fixed, so it stays in place while the page scrolls */}
      <aside className="hidden lg:block fixed top-0 left-0 z-30 h-screen" style={{ width }}>
        {renderSidebar({ open, onOpenChange: setOpen, width })}
      </aside>

      {/* Phone menu bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white shadow-md">
        {renderSidebar({ open: phoneOpen, onOpenChange: setPhoneOpen, width: "", lockBodyScrollWhenOpen: true })}
      </div>

      <main
        className="min-h-screen overflow-y-auto overflow-x-clip lg:pl-[var(--sidebar-width)]"
        style={{ "--sidebar-width": `${width}px` } as CSSProperties}
      >
        <div className="w-full px-4 pt-[60] lg:pt-10">{children}</div>
      </main>
    </div>
  );
}
