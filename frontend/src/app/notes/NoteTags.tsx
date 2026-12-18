import { normalizeTag, tagColor } from "@/utils/tags";
import { Autocomplete, AutocompleteItem } from "@heroui/react";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import { useState } from "react";
import { LuTag, LuX } from "react-icons/lu";

type Props = {
  tags: string[];
  suggestions: string[];
  disabled: boolean;
  onChange: (tags: string[]) => void;
  onSave: () => void;
};

export default function NoteTags({
  tags,
  suggestions,
  disabled,
  onChange,
  onSave,
}: Props) {
  const [entry, setEntry] = useState("");
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const matches = suggestions.filter(
    tag => !tags.includes(tag) && tag.includes(normalizeTag(entry)),
  );

  function add(value: string) {
    const tag = normalizeTag(value);
    if (tag && !tags.includes(tag) && tags.length < 20)
      onChange([...tags, tag]);
    setEntry("");
  }

  return (
    <div
      ref={setAnchor}
      className="note-tags flex flex-wrap items-center gap-2 text-sm"
      onKeyDownCapture={event => {
        const field = event.target;
        if (!(field instanceof HTMLInputElement) || event.nativeEvent.isComposing) return;
        const save = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s";
        if (!save && !entry) return;
        if (event.key === "Enter" && field.getAttribute("aria-activedescendant")) return;
        if (save || event.key === "Enter" || event.key === "," || event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          add(entry);
          if (save) onSave();
        }
      }}
    >
      <LuTag aria-hidden className="text-zinc-500" />
      {tags.map((tag) => (
        <button
          key={tag}
          style={tagColor(tag)}
          type="button"
          aria-label={`Remove tag ${tag}`}
          disabled={disabled}
          onClick={() => onChange(tags.filter((item) => item !== tag))}
          className="flex max-w-full items-center gap-1 rounded-md bg-zinc-500/10 px-2 py-2 text-zinc-800 dark:text-zinc-100"
        >
          <span className="truncate">#{tag}</span>
          <LuX aria-hidden />
        </button>
      ))}
      {tags.length < 20 && (
        <Autocomplete
          key={tags.length}
          aria-label="Add note tag"
          placeholder="Add a tag"
          isDisabled={disabled}
          size="sm"
          variant="bordered"
          className="min-w-0 flex-1 basis-44"
          inputProps={{
            maxLength: 30,
            classNames: { input: "text-base", inputWrapper: "border-1 border-zinc-500/30" },
          }}
          popoverProps={{
            // Native dialogs sit above portals attached to document.body.
            portalContainer: anchor?.closest("dialog") ?? undefined,
            placement: "bottom-start",
            offset: 6,
            containerPadding: 12,
            shouldFlip: true,
            shouldBlockScroll: false,
            disableAnimation: true,
            updatePositionDeps: [matches.length],
            classNames: { base: "overlay-dialog", content: overlayContent + " task-tag-popover" },
          }}
          listboxProps={{ hideEmptyContent: true, itemClasses: { base: overlayOption } }}
          allowsCustomValue
          allowsEmptyCollection={false}
          selectedKey={null}
          inputValue={entry}
          onInputChange={setEntry}
          onSelectionChange={key => {
            if (key != null) add(String(key));
          }}
          onBlur={() => add(entry)}
        >
          {matches.map(tag => (
            <AutocompleteItem key={tag} textValue={tag}>
              <span className="block truncate">#{tag}</span>
            </AutocompleteItem>
          ))}
        </Autocomplete>
      )}
    </div>
  );
}
