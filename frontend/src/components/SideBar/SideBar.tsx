"use client";

import { mainNavData } from "@/constants/sidebarLinks";
import { useMediaQuery } from "react-responsive";
import React, { useState } from "react";
import NavigateButton from "../NavigateButton";
import { HiOutlineMenuAlt1 } from "react-icons/hi";
import NameBox from "./NameBox";
import LogOutButton from "./LogOutButton";
import Logo from "../Logo";
import { useUserStore } from "@/store/useUserStore";
import { usePathname } from "next/navigation";

const brandRow = "flex items-center justify-between pt-5";
const brandSize = 32;

export default function SideBar() {
  const [open, setOpen] = useState(false);
  const [animateDrawer, setAnimateDrawer] = useState(false);
  const mobile = useMediaQuery({ maxWidth: 639 });
  const { userName } = useUserStore();
  const pathname = usePathname() || "";

  const hideSideBar =
    pathname === "/" ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/user/");

  if (hideSideBar) {
    return null;
  }

  return (
    <div>
      <header className={`${brandRow} sm:hidden px-5 pb-3 border-b dark:border-dark-borderDivider`}>
        <Logo variant="full" size={brandSize} />
        <button
          type="button"
          aria-label="Open sidebar"
          aria-expanded={open}
          className="grid size-8 place-items-center rounded focus-visible:ring-2 focus-visible:ring-violet-500"
          onClick={() => {
            setAnimateDrawer(true);
            setOpen(true);
          }}
        >
          <HiOutlineMenuAlt1 size={26} />
        </button>
      </header>
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-200 motion-reduce:transition-none
          ${open ? "opacity-100" : "opacity-0 pointer-events-none"}
          sm:hidden
        `}
        onClick={() => setOpen(false)}
      />
      <aside
        inert={mobile && !open}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && !open) setAnimateDrawer(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        className={`
          app-sidebar fixed z-50 top-0 left-0 h-dvh w-[75%] max-w-[280px] bg-light-backgroundColor dark:bg-dark-backgroundColor
          border-r border-light-borderDivider dark:border-dark-borderDivider px-5 flex flex-col justify-between pb-[env(safe-area-inset-bottom)]
          transform ${animateDrawer ? "transition-transform duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none" : ""}
          ${open ? "translate-x-0" : "-translate-x-full"} sm:translate-x-0 sm:w-[15vw] sm:max-w-none sm:flex
        `}
      >
        <div className={`${brandRow} sm:pt-8 mb-6`}>
          <Logo variant="full" size={brandSize} />
          <button
            type="button"
            aria-label="Close sidebar"
            className="sm:hidden size-8 rounded text-xl focus-visible:ring-2 focus-visible:ring-violet-500"
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
        </div>
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {mainNavData.map((item, index) => (
            <NavigateButton
              key={index}
              name={item.name}
              path={item.path}
              onNavigate={() => setOpen(false)}
              icon={item.icon}
              iconLibrary={item.iconLibrary as "md5" | "io5"}
              selectedClassName="text-white bg-light-buttonActive dark:bg-dark-buttonActive"
              className="hover:bg-light-buttonHover dark:hover:bg-dark-buttonHover hover:text-white gap-5 w-full 
              py-2 mb-4 border border-light-borderPrimary dark:border-dark-borderPrimary 
              rounded-md text-light-textPrimary dark:text-dark-textPrimary 
              text-base font-semibold text-left px-4 transition-colors duration-150"
              unSelectedClassName=""
            />
          ))}
        </main>
        <div className="w-full">
          <LogOutButton />
          <NameBox name={userName} />
        </div>
      </aside>
    </div>
  );
}
