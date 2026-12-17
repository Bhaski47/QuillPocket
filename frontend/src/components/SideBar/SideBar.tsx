"use client";

import { mainNavData } from "@/constants/sidebarLinks";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import NavigateButton from "../NavigateButton";
import { HiOutlineMenuAlt1 } from "react-icons/hi";
import { LuX } from "react-icons/lu";
import NameBox from "./NameBox";
import LogOutButton from "./LogOutButton";
import Logo from "../Logo";
import { useUserStore } from "@/store/useUserStore";
import { usePathname } from "next/navigation";

const menuButton = "grid size-11 shrink-0 touch-manipulation place-items-center rounded-lg hover:bg-zinc-500/10 focus-visible:ring-2 focus-visible:ring-violet-500";

const mobileQuery = "(width < 640px)";

function subscribeToMobile(onChange: () => void) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export default function SideBar() {
  const [open, setOpen] = useState(false);
  const mobile = useSyncExternalStore(subscribeToMobile, () => matchMedia(mobileQuery).matches, () => false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const userName = useUserStore((state) => state.userName);
  const pathname = usePathname() || "";

  useEffect(() => {
    if (mobile && open) closeButton.current?.focus({ preventScroll: true });
  }, [mobile, open]);

  function close() {
    setOpen(false);
    openButton.current?.focus({ preventScroll: true });
  }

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
      <div className="app-sidebar-backdrop sm:hidden" data-open={open} aria-hidden="true" onClick={close} />
      <aside
        id="app-sidebar"
        className="app-sidebar"
        data-open={open}
        inert={mobile && !open}
        onKeyDown={(event) => {
          if (!mobile || !open || !event.currentTarget.contains(event.target as Node)) return;
          if (event.key === "Escape") {
            close();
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
            onClick={close}
          >
            <LuX size={24} />
          </button>
        </div>
        <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {mainNavData.map((item) => (
            <NavigateButton
              key={item.path}
              name={item.name}
              path={item.path}
              onNavigate={() => setOpen(false)}
              icon={item.icon}
              iconLibrary={item.iconLibrary}
              selectedClassName="text-white bg-light-buttonActive dark:bg-dark-buttonActive"
              unSelectedClassName=""
            />
          ))}
        </nav>
        <div className="app-sidebar-account">
          <LogOutButton />
          <NameBox name={userName} />
        </div>
      </aside>
    </>
  );
}
