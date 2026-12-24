import { options, labels, usePreferences } from "../../notes/preferences";
import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Switch,
} from "@heroui/react";
import { LuChevronDown } from "react-icons/lu";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import Divider from "@/utils/Divider";
import { toast } from "@/utils/toast";

export default function NotesSettings({ enabled }: { enabled: boolean }) {
  const [prefs, updatePreference] = usePreferences();
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function update(value: boolean) {
    setSaving(true);
    try {
      await axios.put("/api/user/updateUserDetails", { noteAutosave: value });
      router.refresh();
      toast.success(value ? "Note autosave enabled" : "Note autosave disabled");
    } catch {
      toast.error("Couldn’t update autosave", "Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label="Note settings">
      <div className="flex max-w-3xl items-center justify-between gap-4 px-4 py-8 sm:px-8">
        <div>
          <h2 className="text-lg font-bold">Autosave notes</h2>
          <p className="text-sm">Applies across your account</p>
          <p
            id="autosave-help"
            className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400"
          >
            {enabled
              ? "Edits save automatically when you pause typing."
              : "Choose Save in the editor to keep your changes."}
          </p>
        </div>
        <Switch
          aria-label="Autosave notes"
          aria-describedby="autosave-help"
          color="secondary"
          isSelected={enabled}
          isDisabled={saving}
          onValueChange={update}
        />
      </div>
      <Divider />
      <div className="max-w-3xl space-y-5 px-4 py-7 sm:px-8">
        <h2 className="text-lg font-bold">On this device</h2>
        {(Object.keys(options) as (keyof typeof options)[]).map((key) => {
          const opts = options[key] as Record<string, string>;
          const currentLabel = opts[prefs[key]] ?? "";
          return (
            <div
              key={key}
              className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium"
            >
              <span id={`notes-pref-${key}`}>{labels[key]}</span>
              <Dropdown placement="bottom-end" classNames={{ content: overlayContent }}>
                <DropdownTrigger>
                  <Button
                    type="button"
                    variant="bordered"
                    aria-labelledby={`notes-pref-${key}`}
                    className="h-10 w-48 max-w-full justify-between rounded-lg border-zinc-300 bg-[var(--ui-surface)] px-3 text-sm font-medium text-light-textPrimary focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-zinc-600 dark:text-dark-textPrimary"
                    endContent={<LuChevronDown size={15} className="shrink-0 opacity-70" />}
                  >
                    <span className="truncate">{currentLabel}</span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label={labels[key]}
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[prefs[key]]}
                  onAction={(value) => updatePreference(key, String(value))}
                  itemClasses={{ base: overlayOption }}
                >
                  {Object.entries(opts).map(([value, name]) => (
                    <DropdownItem key={value}>{name}</DropdownItem>
                  ))}
                </DropdownMenu>
              </Dropdown>
            </div>
          );
        })}
      </div>
    </section>
  );
}
