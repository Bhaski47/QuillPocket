"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { LuArrowUpDown, LuSearch, LuX } from "react-icons/lu";

export function SearchField({ label, placeholder, value, onChange, maxLength }: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (query: string) => void;
  maxLength?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  function clear() {
    onChange("");
    input.current?.focus();
  }

  return (
    <div className="search-surface flex min-w-0 flex-1 items-center">
      <button type="button" className="filter-icon" aria-label="Search" onClick={() => input.current?.focus()}>
        <LuSearch size={17} />
      </button>
      <input
        ref={input}
        type="search"
        inputMode="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") clear();
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="min-w-0 flex-1 bg-transparent pr-1 text-base [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" className="filter-icon" aria-label="Clear Search" onClick={clear}>
          <LuX size={18} />
        </button>
      )}
    </div>
  );
}

export function SortField({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (key: string) => void;
}) {
  return (
    <label className="sort-field search-surface" title={options[value]}>
      <LuArrowUpDown size={17} />
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </label>
  );
}

export function FilterLabel({ text }: { text: string }) {
  return <span className="filter-label" data-label={text}><span>{text}</span></span>;
}

export function FilterGroup({ label, selected, children, compact = false }: {
  label: string;
  selected: number;
  children: ReactNode;
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <div role="group" aria-label={label} className={compact ? "segments view" : "segments filter-group"}>
      <motion.span
        aria-hidden
        className="segment-indicator"
        initial={false}
        animate={{ x: selected * 100 + "%" }}
        transition={{ type: "tween", duration: reduced ? 0 : 0.33, ease: [0.22, 1, 0.36, 1] }}
      />
      {children}
    </div>
  );
}

export function TagFilters({ label, tags, value, onChange, counts }: {
  label: string;
  tags: string[];
  value: string;
  onChange: (tag: string) => void;
  counts?: Map<string, number>;
}) {
  if (!tags.length) return null;
  const visible = tags.slice(0, 6);
  if (value && !visible.includes(value)) visible[visible.length - 1] = value;

  return (
    <div className="tag-filters" role="group" aria-label={label}>
      <button type="button" aria-pressed={!value} onClick={() => onChange("")}><FilterLabel text="All tags" /></button>
      {visible.map(tag => (
        <button key={tag} type="button" title={"#" + tag} aria-pressed={value === tag}
          onClick={() => onChange(value === tag ? "" : tag)}>
          <FilterLabel text={"#" + tag} />{counts && <span className="ml-1 shrink-0 text-xs">{counts.get(tag) ?? 0}</span>}
        </button>
      ))}
      {tags.length > 1 && (
        <select aria-label="More tags" className={tags.length <= 6 ? "narrow-tags" : ""}
          value={value} onChange={event => onChange(event.target.value)}>
          <option value="">More tags</option>
          {tags.map(tag => <option key={tag} value={tag}>#{tag}</option>)}
        </select>
      )}
    </div>
  );
}
