"use client";
import { NavigateButtonProps } from "@/types";
import React from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { MdTaskAlt, MdOutlineSettings } from "react-icons/md";
import { IoCalendarOutline, IoDocumentTextOutline, IoPricetagsOutline } from "react-icons/io5";

const iconLibraries: Record<string, Record<string, React.ComponentType<{ size?: number }>>> = {
  md: { MdTaskAlt, MdOutlineSettings },
  io5: { IoCalendarOutline, IoDocumentTextOutline, IoPricetagsOutline },
};

export default function NavigateButton({
  name,
  path,
  icon,
  iconLibrary,
  onNavigate
}: NavigateButtonProps) {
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
    <button
      type="button"
      aria-current={isSettings ? "page" : undefined}
      onClick={handleClick}
      className={`app-nav-button flex min-h-11 w-full items-center rounded-lg border text-left font-semibold
        border-light-borderPrimary dark:border-dark-borderPrimary transition-colors duration-150
        hover:bg-light-buttonHover hover:text-white dark:hover:bg-dark-buttonHover
        ${isSettings ? "bg-light-buttonActive text-white dark:bg-dark-buttonActive" : ""}`}
    >
      {Icon && <Icon size={20} />}
      <span>{name}</span>
    </button>
  );
}
