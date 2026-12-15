import { useState } from "react";
import { LuTag, LuX } from "react-icons/lu";

type Props = {
  tags: string[];
  suggestions: string[];
  disabled: boolean;
  onChange: (tags: string[]) => void;
};

export default function NoteTags({ tags, suggestions, disabled, onChange }: Props) {
  const [entry, setEntry] = useState("");

  function add(value: string) {
    const tag = value.trim().replace(/^#+/, "").trim().toLowerCase();
    if (tag && !tags.includes(tag) && tags.length < 20) onChange([...tags, tag]);
    setEntry("");
  }

  return (
    <div className="mt-3 flex max-h-32 shrink-0 flex-wrap items-center gap-2 overflow-y-auto text-sm">
      <LuTag aria-hidden className="text-zinc-500" />
      {tags.map((tag) => (
        <button key={tag} type="button" aria-label={`Remove tag ${tag}`} disabled={disabled}
          onClick={() => onChange(tags.filter((item) => item !== tag))}
          className="flex max-w-full items-center gap-1 rounded-md bg-violet-500/10 px-2 py-1 text-violet-700 dark:text-violet-300">
          <span className="truncate">#{tag}</span><LuX aria-hidden />
        </button>
      ))}
      {tags.length < 20 && (
        <input aria-label="Add note tag" list="note-tag-options" maxLength={30} disabled={disabled}
          placeholder="Add tag and press Enter" value={entry}
          className="min-w-0 flex-1 basis-44 bg-transparent py-1.5"
          onChange={(event) => setEntry(event.target.value)}
          onBlur={(event) => add(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (!event.nativeEvent.isComposing && (event.key === "Enter" || event.key === ",")) {
              event.preventDefault();
              add(entry);
            }
          }} />
      )}
      <datalist id="note-tag-options">
        {suggestions.filter((tag) => !tags.includes(tag)).map((tag) => <option key={tag} value={tag} />)}
      </datalist>
    </div>
  );
}
