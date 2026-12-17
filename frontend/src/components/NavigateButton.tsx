"use client";
import { NavigateButtonProps } from "@/types";
import React from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import * as MdIcons from "react-icons/md";
import * as FaIcons from "react-icons/fa";
import * as BsIcons from "react-icons/bs";
import * as IO5Icons from "react-icons/io5";

export default function NavigateButton({
  name,
  path,
  icon,
  iconLibrary,
  unSelectedClassName,
  selectedClassName,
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

  const iconLibraries: Record<
    string,
    Record<string, React.ComponentType<{ size?: number }>>
  > = {
    md: MdIcons,
    fa: FaIcons,
    bs: BsIcons,
    io5: IO5Icons,
  };

  const Icon = iconLibrary && icon ? iconLibraries[iconLibrary][icon] : null;
  return (
    <button
      type="button"
      aria-current={isSettings ? "page" : undefined}
      onClick={handleClick}
      className={`app-nav-button flex min-h-11 w-full items-center rounded-lg font-semibold text-left
    border border-light-borderPrimary dark:border-dark-borderPrimary
    hover:bg-light-buttonHover dark:hover:bg-dark-buttonHover hover:text-white transition-colors duration-150
    ${isSettings ? selectedClassName : unSelectedClassName}
  `}
    >
      {Icon && <Icon size={20} />}
      <span>{name}</span>
    </button>
  );
}
