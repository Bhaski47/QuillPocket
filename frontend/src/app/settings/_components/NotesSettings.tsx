import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Switch } from "@heroui/react";
import Divider from "@/utils/Divider";
import { toast } from "@/utils/toast";

export default function NotesSettings({ enabled }: { enabled: boolean }) {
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
      <h2 className="px-4 py-8 text-lg font-bold sm:px-8">Notes</h2>
      <Divider />
      <div className="flex max-w-3xl items-center justify-between gap-4 px-4 py-8 sm:px-8">
        <div>
          <h3 className="font-semibold">Autosave notes</h3>
          <p id="autosave-help" className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {enabled ? "Edits save automatically when you pause typing." : "Choose Save in the editor to keep your changes."}
          </p>
        </div>
        <Switch aria-label="Autosave notes" aria-describedby="autosave-help" color="secondary"
          isSelected={enabled} isDisabled={saving} onValueChange={update} />
      </div>
      <Divider />
    </section>
  );
}
