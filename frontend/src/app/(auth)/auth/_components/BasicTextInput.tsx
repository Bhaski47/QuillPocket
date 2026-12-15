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
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          submit();
        }
      }}
      className={`w-full border-0 border-b-2 border-b-black dark:border-b-white/40 focus-within:border-b-light-buttonPrimary dark:focus-within:border-b-dark-buttonPrimary px-2 py-2 outline-none rounded-none sm:rounded-none flex justify-between transition-colors ${className ?? ""}`}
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
        className="w-full bg-transparent text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 font-medium outline-none"
      />
      {isPassword && (
        <div
          className="self-end cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          onClick={() => setShowPassword((prev) => !prev)}
        >
          {showPassword ? <FaRegEye size={18} /> : <FaRegEyeSlash size={18} />}
        </div>
      )}
    </div>
  );
}
