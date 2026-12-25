import { BasicTextInputType } from "@/types";
import { useState } from "react";
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa";

export default function BasicTextInput({
  placeholder,
  value,
  onChange,
  className,
  submit,
  name,
  id,
  autoComplete,
  inputRef,
  type,
}: BasicTextInputType) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = placeholder.toLowerCase() === "password";
  const inputType =
    type ?? (!isPassword ? "text" : isPassword && showPassword ? "text" : "password");

  return (
    <div
      className={`auth-text-field w-full search-surface px-3 flex items-center justify-between transition-colors ${className ?? ""}`}
    >
      <input
        ref={inputRef}
        name={name}
        id={id}
        type={inputType}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }}
        className="min-w-0 flex-1 bg-transparent text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 font-medium"
      />
      {isPassword && (
        <button
          type="button"
          aria-label={showPassword ? "Hide password" : "Show password"}
          className="cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => setShowPassword((prev) => !prev)}
        >
          {showPassword ? <FaRegEye size={18} /> : <FaRegEyeSlash size={18} />}
        </button>
      )}
    </div>
  );
}
