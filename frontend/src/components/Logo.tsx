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

  // Primary text color of the application for QuillPocket typography
  const textClass =
    mode === "light"
      ? "text-light-textPrimary"
      : mode === "dark"
      ? "text-dark-textPrimary"
      : "text-light-textPrimary dark:text-dark-textPrimary";

  const LogoIcon = (
    <svg
      width={pixelSize}
      height={pixelSize}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 select-none ${iconColorClass}`}
    >
      <path
        d="M9 12.5v-7A3 3 0 0 1 12 2.5h9l8 8v15.8a3 3 0 0 1-3 3H13m8-27v6a2 2 0 0 0 2 2h6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.3 23.2c-.2-6.7 5.2-11.9 13.7-12.8-.8 7.2-4.8 13.3-12.4 13.8l-2.1 5.1a.9.9 0 0 1-1.7-.7l2.5-5.4Z"
        fill="#C96531"
      />
      <path
        d="M5.5 24.5c1.8-3.7 4.1-6.4 7.3-8.9"
        stroke="#FFF2E7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );

  if (variant === "icon" || !showText) {
    return (
      <div
        className={`inline-flex items-center cursor-pointer ${className}`}
        onClick={onClick}
        title="QuillPocket"
      >
        {LogoIcon}
      </div>
    );
  }

  // Full lockup (Logo Icon + "QuillPocket" Typography in application text color)
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${onClick ? "cursor-pointer" : ""} ${className}`}
      onClick={onClick}
    >
      {LogoIcon}
      <span className={`font-extrabold tracking-tight text-xl sm:text-2xl ${textClass} flex items-center`}>
        QuillPocket
      </span>
    </div>
  );
}
