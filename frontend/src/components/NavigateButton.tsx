"use client";
import { NavigateButtonProps } from "@/types";
import React from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { MdTaskAlt, MdOutlineSettings } from "react-icons/md";
import { IoCalendarOutline, IoDocumentTextOutline, IoPricetagsOutline } from "react-icons/io5";
import { Tooltip } from "@heroui/react";

const iconLibraries: Record<string, Record<string, React.ComponentType<{ size?: number; className?: string }>>> = {
  md: { MdTaskAlt, MdOutlineSettings },
  io5: { IoCalendarOutline, IoDocumentTextOutline, IoPricetagsOutline },
};

const tooltipClasses = {
  content:
    "rounded-lg border border-[var(--ui-line)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-semibold text-light-textPrimary dark:text-dark-textPrimary shadow-md",
};

export default function NavigateButton({
  name,
  path,
  icon,
  iconLibrary,
  onNavigate,
  collapsed = false,
}: NavigateButtonProps & { collapsed?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  function handleClick() {
    onNavigate?.();
    router.push(path);
  }

  const isSettings =
    pathname.startsWith(path) ||
    pathname.split("/")[1] === path.split("/")[1] ||
    pathname.split("/").pop() === path.split("/").pop();

  const Icon = iconLibrary && icon ? iconLibraries[iconLibrary]?.[icon] : null;
  return (
    <Tooltip
      content={name}
      placement="right"
      delay={120}
      closeDelay={0}
      offset={10}
      isDisabled={!collapsed}
      classNames={tooltipClasses}
    >
      <button
        type="button"
        aria-label={collapsed ? name : undefined}
        aria-current={isSettings ? "page" : undefined}
        onClick={handleClick}
        className={`app-nav-button flex min-h-11 w-full items-center rounded-lg border text-left font-semibold
          border-light-borderPrimary dark:border-dark-borderPrimary
          transition-[background-color,color,border-color,transform] duration-150
          hover:bg-light-buttonHover hover:text-white dark:hover:bg-dark-buttonHover
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98]
          ${isSettings ? "bg-light-buttonActive text-white dark:bg-dark-buttonActive" : ""}`}
      >
        {Icon && <Icon size={22} className="shrink-0" />}
        <span className="sidebar-label truncate">{name}</span>
      </button>
    </Tooltip>
  );
}
