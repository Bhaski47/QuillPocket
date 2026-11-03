import React from "react";

interface LogoProps {
  variant?: "icon" | "full";
  size?: "sm" | "md" | "lg" | number;
  className?: string;
  onClick?: () => void;
  showText?: boolean;
  mode?: "auto" | "light" | "dark";
}

export default function Logo({
  variant = "full",
  size = "md",
  className = "",
  onClick,
  showText = true,
  mode = "auto",
}: LogoProps) {
  // Generate a unique ID per instance to prevent SVG gradient collisions in Next.js DOM
  const uniqueId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `nq-star-${uniqueId}`;

  const pixelSize =
    typeof size === "number"
      ? size
      : size === "sm"
      ? 28
      : size === "lg"
      ? 48
      : 36;

  // Icon uses exact reference colors: Charcoal in light mode, Pure White in dark mode
  const iconColorClass =
    mode === "light"
      ? "text-[#312D2D]"
      : mode === "dark"
      ? "text-white"
      : "text-[#312D2D] dark:text-white";

  // Primary text color of the application for NoteQuick typography
  const textClass =
    mode === "light"
      ? "text-light-textPrimary"
      : mode === "dark"
      ? "text-dark-textPrimary"
      : "text-light-textPrimary dark:text-dark-textPrimary";

  // The NoteQuick Sparkle Document Vector Mark with Amber Gradient Star
  const LogoIcon = (
    <svg
      width={pixelSize}
      height={pixelSize}
      viewBox="86 90 336 336"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${iconColorClass}`}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="2500"
          y1="2300"
          x2="3900"
          y2="900"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#EAA154" />
          <stop offset="40%" stopColor="#E37B3B" />
          <stop offset="100%" stopColor="#C55227" />
        </linearGradient>
      </defs>
      <g transform="translate(0, 512) scale(0.1, -0.1)">
        {/* Document Frame - Inverts dynamically: Dark Charcoal in light mode, Pure White in dark mode */}
        <path
          fill="currentColor"
          d="M1480 4170 c-113 -17 -211 -78 -268 -167 -65 -101 -62 -39 -62 -1425 0 -893 3 -1272 11 -1310 6 -29 22 -73 34 -98 29 -58 112 -135 172 -161 84 -36 178 -41 714 -37 547 3 540 3 580 52 43 53 27 139 -33 176 -32 19 -49 20 -548 20 -515 0 -516 0 -560 23 -87 44 -80 -75 -83 1323 -2 1228 -2 1239 18 1274 12 21 39 44 65 58 l45 22 670 -2 670 -3 5 -250 c5 -232 7 -253 27 -290 29 -55 78 -100 138 -127 47 -21 66 -23 302 -26 l252 -4 3 -497 c3 -459 4 -499 21 -524 62 -95 209 -87 259 13 16 32 18 80 18 556 0 440 -2 529 -15 575 -15 52 -31 69 -388 423 -267 265 -385 375 -417 390 -44 21 -54 21 -810 22 -421 1 -790 -2 -820 -6z"
        />
        {/* Star Sparkle - Rich Warm Amber/Orange Gradient in both variants */}
        <path
          fill={`url(#${gradId})`}
          d="M3129 2257 c-37 -25 -45 -38 -89 -149 -74 -183 -201 -305 -385 -368 -102 -35 -135 -74 -135 -159 0 -48 3 -57 38 -91 25 -25 59 -44 104 -59 176 -58 310 -195 387 -395 34 -89 52 -113 98 -132 62 -27 123 -13 170 38 11 12 35 59 52 103 76 197 220 335 418 399 167 55 163 244 -7 293 -130 37 -260 129 -334 236 -21 30 -56 101 -80 158 -33 83 -48 108 -75 126 -46 31 -116 31 -162 0z m115 -386 c48 -78 155 -186 239 -240 l67 -44 -55 -31 c-82 -46 -177 -136 -235 -223 -29 -43 -54 -78 -56 -78 -2 0 -18 23 -35 50 -68 107 -176 211 -272 263 l-39 21 34 17 c95 49 243 191 289 278 13 25 25 46 26 46 1 0 18 -26 37 -59z"
        />
      </g>
    </svg>
  );

  if (variant === "icon" || !showText) {
    return (
      <div
        className={`inline-flex items-center cursor-pointer ${className}`}
        onClick={onClick}
        title="NoteQuick"
      >
        {LogoIcon}
      </div>
    );
  }

  // Full lockup (Logo Icon + "NoteQuick" Typography in application text color)
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none cursor-pointer ${className}`}
      onClick={onClick}
    >
      {LogoIcon}
      <span className={`font-extrabold tracking-tight text-xl sm:text-2xl ${textClass} flex items-center`}>
        <span>NoteQuick</span>
        {/* <span className="font-black ml-0.5">Quick</span> */}
      </span>
    </div>
  );
}
