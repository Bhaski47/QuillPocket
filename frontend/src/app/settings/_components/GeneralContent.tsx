import { useState, useEffect } from "react";
import { LuCheck } from "react-icons/lu";
import { Select, SelectItem, Switch } from "@heroui/react";
import { startupPages } from "@/constants/startup";
import { useGeneral } from "@/provider/GeneralProvider";
import InstallAppRow from "./InstallAppRow";

const rows = [
  {
    key: "startup", label: "When QuillPocket opens",
    help: "Choose the default page for this device.",
    options: Object.fromEntries(startupPages.map(({ path, label }) => [path, label])),
  },
  {
    key: "remember", label: "Remember last opened page",
    help: "Reopen the last page you used in My Tasks, Notes, Calendar or Tags.",
  },
  {
    key: "taskFilter", label: "Default task filter",
    help: "Choose which tasks to show when you open My Tasks.",
    options: { ALL: "All tasks", ACTIVE: "Pending", COMPLETED: "Completed" },
  },
  {
    key: "taskSort", label: "Default task sorting",
    help: "Order tasks by their scheduled date.",
    options: { DESC: "Newest first", ASC: "Oldest first" },
  },
  {
    key: "weekStart", label: "Start of week",
    help: "Applies to Calendar and task date pickers.",
    options: { sun: "Sunday", mon: "Monday" },
  },
  {
    key: "timeFormat", label: "Time format",
    help: "Show times as 2:30 PM or 14:30.",
    options: { "12": "12-hour", "24": "24-hour" },
  },
  {
    key: "dateFormat", label: "Date format",
    help: "Choose whether the day or month comes first.",
    options: { "DD/MM/YYYY": "DD/MM/YYYY", "MM/DD/YYYY": "MM/DD/YYYY" },
  },
  {
    key: "confirmDelete", label: "Confirm before deleting",
    help: "Ask before deleting tasks, tags or notes, including permanent deletion from Trash. Account deletion always requires confirmation.",
  },
  {
    key: "moveNoteSchedule", label: "Move Tasks to Notes",
    help: "Choose whether to include task dates and times when moving tasks to Notes.",
    options: {
      always: "Always include",
      ask: "Ask every time",
      never: "Never include",
    },
  },
] as const;

export default function GeneralContent() {
  const { prefs, save } = useGeneral();
  const [saved, setSaved] = useState<{ key: string } | null>(null);
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(null), 1700);
    return () => window.clearTimeout(timer);
  }, [saved]);

  function update(key: string, value: string | boolean) {
    if (save({ [key]: value })) setSaved({ key });
  }
  return (
    <section aria-label="General settings" className="divide-y divide-light-borderPrimary dark:divide-dark-borderSecondary mx-4 sm:mx-8">
      {rows.map(row => (
        <div key={row.key} className={`flex gap-3 py-5 md:items-center md:justify-between md:gap-6 ${
          "options" in row ? "flex-col md:flex-row" : "items-center justify-between"
        }`}>
          <div>
            <div className="flex items-center gap-2">
              <h2 id={row.key + "-label"} className="text-lg font-bold">{row.label}</h2>
              <span role="status" className="shrink-0 text-emerald-600 dark:text-emerald-400">
                {saved?.key === row.key && <><LuCheck aria-hidden /><span className="sr-only">Saved</span></>}
              </span>
            </div>
            <p id={row.key + "-help"} className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
              {row.help}
            </p>
          </div>
          {"options" in row ? (
            <Select
              aria-labelledby={row.key + "-label"}
              aria-describedby={row.key + "-help"}
              className="md:w-48 md:shrink-0"
              variant="bordered"
              radius="md"
              classNames={{ trigger: "min-h-11 border border-[var(--ui-line)] bg-light-backgroundColor shadow-none dark:bg-dark-backgroundColor" }}
              popoverProps={{ disableAnimation: true, shouldCloseOnScroll: false, shouldBlockScroll: true }}
              disallowEmptySelection
              selectedKeys={[prefs[row.key]]}
              onSelectionChange={keys => {
                const value = String(Array.from(keys)[0]);
                if (Object.hasOwn(row.options, value) && value !== prefs[row.key]) {
                  update(row.key, value);
                }
              }}
            >
              {Object.entries(row.options).map(([key, text]) => (
                <SelectItem key={key}>{text}</SelectItem>
              ))}
            </Select>
          ) : (
            <Switch
              aria-labelledby={row.key + "-label"}
              aria-describedby={row.key + "-help"}
              color="secondary"
              isSelected={prefs[row.key]}
              onValueChange={checked => update(row.key, checked)}
            />
          )}
        </div>
      ))}
      <InstallAppRow />
    </section>
  );
}
