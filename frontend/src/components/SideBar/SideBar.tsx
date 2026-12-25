"use client";

import { mainNavData } from "@/constants/sidebarLinks";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import NavigateButton from "../NavigateButton";
import { HiOutlineMenuAlt1 } from "react-icons/hi";
import { LuPanelLeftClose, LuPanelLeftOpen, LuX } from "react-icons/lu";
import { FiDownload } from "react-icons/fi";
import NameBox from "./NameBox";
import LogOutButton from "./LogOutButton";
import Logo from "../Logo";
import { useUserStore } from "@/store/useUserStore";
import { usePathname } from "next/navigation";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { Tooltip } from "@heroui/react";

const menuButton =
  "grid size-11 shrink-0 touch-manipulation place-items-center rounded-lg hover:bg-zinc-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-95 transition-transform duration-100";

const sidebarTooltipClasses = {
  content:
    "rounded-lg border border-[var(--ui-line)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-semibold text-light-textPrimary dark:text-dark-textPrimary shadow-md",
};

const mobileQuery = "(width < 640px)";
const desktopCollapseQuery = "(min-width: 1120px)";
const COLLAPSE_KEY = "quillpocket.sidebar.collapsed";

function subscribeToQuery(query: string, onChange: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function subscribeCollapsed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(COLLAPSE_KEY, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(COLLAPSE_KEY, onChange);
  };
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "true";
  } catch {
    return false;
  }
}

export default function SideBar() {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const mobile = useSyncExternalStore(
    (cb) => subscribeToQuery(mobileQuery, cb),
    () => matchMedia(mobileQuery).matches,
    () => false,
  );
  const canCollapse = useSyncExternalStore(
    (cb) => subscribeToQuery(desktopCollapseQuery, cb),
    () => matchMedia(desktopCollapseQuery).matches,
    () => false,
  );
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const navigatingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    width: number;
    decided: boolean;
    active: boolean;
  } | null>(null);
  const userName = useUserStore((state) => state.userName);
  const pathname = usePathname() || "";
  const { isInstallable, isInstalled, promptInstall } = usePWAInstall();

  const isOpen = mobile && open;
  const isCollapsed = !mobile && canCollapse && collapsed;

  // Keep layout offset CSS variable synced with collapsed preference.
  useEffect(() => {
    const root = document.documentElement;
    if (isCollapsed) {
      root.style.setProperty("--sidebar-width", "72px");
    } else {
      root.style.removeProperty("--sidebar-width");
    }
    return () => {
      root.style.removeProperty("--sidebar-width");
    };
  }, [isCollapsed]);

  const toggleCollapsed = () => {
    try {
      localStorage.setItem(COLLAPSE_KEY, String(!collapsed));
    } catch {
      // Storage unavailable
    }
    window.dispatchEvent(new Event(COLLAPSE_KEY));
  };

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (sidebarRef.current) {
      sidebarRef.current.style.transform = "";
      sidebarRef.current.removeAttribute("data-swiping");
    }
    if (backdropRef.current) {
      backdropRef.current.style.opacity = "";
      backdropRef.current.removeAttribute("data-swiping");
    }
    if (restoreFocus) {
      requestAnimationFrame(() => {
        openButton.current?.focus({ preventScroll: true });
      });
    }
  }, []);

  // Focus close button on mobile open and wire Android back navigation.
  useEffect(() => {
    if (!isOpen) return;
    closeButton.current?.focus({ preventScroll: true });

    const pushedPath = location.pathname;
    const marker = () => {
      history.pushState({ ...history.state, sidebarOpen: true }, "", location.href);
    };
    if (!history.state?.sidebarOpen) marker();

    const onPopState = () => {
      close(true);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      queueMicrotask(() => {
        if (!navigatingRef.current && location.pathname === pushedPath && history.state?.sidebarOpen) {
          history.replaceState({ ...history.state, sidebarOpen: undefined }, "", location.href);
        }
        navigatingRef.current = false;
      });
    };
  }, [isOpen, close]);

  // Direct-manipulation swipe-to-close on mobile (zero React re-renders during drag).
  const onPointerDown: React.PointerEventHandler<HTMLElement> = (e) => {
    if (!mobile || !open) return;
    const sidebar = sidebarRef.current;
    if (!sidebar) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      width: sidebar.offsetWidth || 284,
      decided: false,
      active: false,
    };
  };

  const onPointerMove: React.PointerEventHandler<HTMLElement> = (e) => {
    const drag = dragRef.current;
    const sidebar = sidebarRef.current;
    const backdrop = backdropRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !sidebar || !backdrop) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.decided) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      drag.decided = true;
      // Do not interfere with vertical scrolling of nav links.
      if (Math.abs(dy) >= Math.abs(dx)) {
        dragRef.current = null;
        return;
      }
      drag.active = true;
      sidebar.setAttribute("data-swiping", "true");
      backdrop.setAttribute("data-swiping", "true");
    }

    if (!drag.active) return;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityX = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const translate = dx <= 0 ? dx : dx * 0.12;
    sidebar.style.transform = `translate3d(${translate}px, 0, 0)`;
    const progress = Math.max(0, Math.min(1, 1 + Math.min(0, dx) / drag.width));
    backdrop.style.opacity = String(progress);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const sidebar = sidebarRef.current;
    const backdrop = backdropRef.current;
    dragRef.current = null;
    if (!drag || drag.pointerId !== e.pointerId || !sidebar || !backdrop || !drag.active) {
      return;
    }

    const dx = e.clientX - drag.startX;
    const shouldClose = dx < -Math.min(100, drag.width * 0.35) || drag.velocityX < -0.45;

    sidebar.removeAttribute("data-swiping");
    backdrop.removeAttribute("data-swiping");
    sidebar.style.transform = "";
    backdrop.style.opacity = "";

    if (shouldClose) {
      close(true);
    }
  };

  if (pathname === "/" || pathname === "/auth" || pathname.startsWith("/auth/") || pathname.startsWith("/user/")) {
    return null;
  }

  return (
    <>
      <header className="app-topbar sm:hidden">
        <Logo size={32} className="app-brand" />
        <button
          ref={openButton}
          type="button"
          aria-label="Open sidebar"
          aria-controls="app-sidebar"
          aria-expanded={open && mobile}
          className={menuButton}
          onClick={() => setOpen(true)}
        >
          <HiOutlineMenuAlt1 size={24} />
        </button>
      </header>
      <div
        ref={backdropRef}
        className="app-sidebar-backdrop sm:hidden"
        data-open={isOpen}
        aria-hidden="true"
        onClick={() => close(true)}
      />
      <aside
        ref={sidebarRef}
        id="app-sidebar"
        className="app-sidebar"
        data-open={isOpen}
        data-collapsed={isCollapsed ? "true" : "false"}
        inert={mobile && !isOpen}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={(event) => {
          if (!mobile || !open || !event.currentTarget.contains(event.target as Node)) return;
          if (event.key === "Escape") {
            close(true);
          }
          if (event.key === "Tab") {
            const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (event.shiftKey && event.target === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && event.target === last) {
              event.preventDefault();
              first?.focus();
            }
          }
        }}
      >
        <div className="app-sidebar-brand">
          <Logo size={32} className="app-brand" />
          <button
            ref={closeButton}
            type="button"
            aria-label="Close sidebar"
            className={menuButton + " sm:hidden"}
            onClick={() => close(true)}
          >
            <LuX size={24} />
          </button>
          {canCollapse && (
            <Tooltip
              content={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              placement="right"
              delay={120}
              closeDelay={0}
              offset={10}
              classNames={sidebarTooltipClasses}
            >
              <button
                type="button"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!isCollapsed}
                onClick={toggleCollapsed}
                className="hidden min-[1120px]:grid size-10 shrink-0 place-items-center rounded-lg text-[var(--ui-muted)] hover:bg-zinc-500/10 hover:text-light-textPrimary dark:hover:text-dark-textPrimary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-95 transition-[background-color,color,transform] duration-150"
              >
                {isCollapsed ? <LuPanelLeftOpen size={22} /> : <LuPanelLeftClose size={22} />}
              </button>
            </Tooltip>
          )}
        </div>
        <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {mainNavData.map((item) => (
            <NavigateButton
              key={item.path}
              name={item.name}
              path={item.path}
              collapsed={isCollapsed}
              onNavigate={() => {
                navigatingRef.current = true;
                close(false);
              }}
              icon={item.icon}
              iconLibrary={item.iconLibrary}
            />
          ))}
        </nav>
        <div className="app-sidebar-account">
          {isInstallable && !isInstalled && (
            <Tooltip
              content="Install App"
              placement="right"
              delay={120}
              closeDelay={0}
              offset={10}
              isDisabled={!isCollapsed}
              classNames={sidebarTooltipClasses}
            >
              <button
                type="button"
                aria-label="Install QuillPocket"
                onClick={() => void promptInstall()}
                className="app-nav-button ui-tint flex min-h-11 w-full items-center rounded-lg text-left font-semibold text-[var(--ui-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 transition-colors hover:border-current active:scale-[0.98]"
              >
                <FiDownload size={22} className="shrink-0" />
                <span className="sidebar-label truncate">Install App</span>
              </button>
            </Tooltip>
          )}
          <LogOutButton collapsed={isCollapsed} />
          <NameBox name={userName} collapsed={isCollapsed} />
        </div>
      </aside>
    </>
  );
}
