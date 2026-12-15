import { useEffect, useEffectEvent, useRef, useState } from "react";
import { MdCheck, MdOutlineDelete, MdOutlinePushPin, MdPushPin, MdClose } from "react-icons/md";
import { isConflict, newNote, removeNote, saveNote, type Note } from "./api";
import NoteTags from "./NoteTags";
import { toast } from "@/utils/toast";

type Props = {
  initial: Note;
  autosave: boolean;
  suggestions: string[];
  onSaved: (note: Note) => void;
  onClose: (reload?: boolean) => void;
};

const iconButton = "grid size-10 place-items-center rounded-lg hover:bg-zinc-500/10 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-40";

export default function NoteEditor({ initial, autosave, suggestions, onSaved, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState<"clean" | "dirty" | "pending" | "failed" | "conflict">("clean");
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const latest = useRef(initial);
  const saved = useRef(initial);
  const timer = useRef<number | undefined>(undefined);
  const saving = useRef<Promise<boolean> | null>(null);

  // Only one write at a time. Merge the server revision into any edits made
  // while that request was running, without replacing newer text.
  async function drain() {
    try {
      while (latest.current !== saved.current) {
        const sent = latest.current;
        if (sent.revision === null && !sent.title.trim() && !sent.body.trim()) {
          setStatus("clean");
          return true;
        }
        const result = await saveNote(sent);
        saved.current = result;
        latest.current = latest.current === sent ? result : { ...latest.current, revision: result.revision };
        setDraft(latest.current);
        onSaved(result);
      }
      setStatus("clean");
      return true;
    } catch (error) {
      window.clearTimeout(timer.current);
      setStatus(isConflict(error) ? "conflict" : "failed");
      return false;
    }
  }

  function flush() {
    window.clearTimeout(timer.current);
    if (!saving.current) {
      setStatus("pending");
      saving.current = drain().finally(() => { saving.current = null; });
    }
    return saving.current;
  }

  function change(patch: Partial<Note>) {
    latest.current = { ...latest.current, ...patch };
    setDraft(latest.current);
    if (status === "conflict") return;
    if (!autosave) {
      const original = saved.current;
      const next = latest.current;
      const unchanged = next.title === original.title && next.body === original.body &&
        next.pinned === original.pinned && next.tags.length === original.tags.length &&
        next.tags.every((tag, index) => tag === original.tags[index]);
      if (unchanged) latest.current = original;
      setStatus(unchanged ? "clean" : "dirty");
      return;
    }
    setStatus("pending");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 550);
  }

  // Client-side Back navigation can unmount the modal before the debounce expires.
  const flushOnLeave = useEffectEvent(() => {
    if (autosave && status === "pending" && latest.current !== saved.current) void flush();
  });

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => {
      window.clearTimeout(timer.current);
      flushOnLeave();
      node.close();
    };
  }, []);

  useEffect(() => {
    if (status === "clean") return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function hide() {
      if (document.hidden) flushOnLeave();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [status]);

  function close() {
    if (busy || status === "conflict") return;
    if (confirmDelete) return setConfirmDelete(false);
    if (confirmDiscard) return setConfirmDiscard(false);
    if (status === "clean") return onClose();
    if (!autosave || status === "failed") return setConfirmDiscard(true);
    void saveAndClose();
  }

  async function saveAndClose() {
    if (busy || status === "conflict") return;
    setConfirmDiscard(false);
    setBusy(true);
    if (await flush()) onClose();
    else setBusy(false);
  }

  async function deleteNote() {
    setBusy(true);
    try {
      await removeNote(saved.current);
      onClose(true);
    } catch (error) {
      setConfirmDelete(false);
      if (isConflict(error)) setStatus("conflict");
      else toast.error("Couldn’t delete note", "Please try again.");
      setBusy(false);
    }
  }

  const locked = busy || confirmDelete || confirmDiscard;
  const empty = draft.revision === null && !draft.title.trim() && !draft.body.trim();
  const problem = status === "failed" || status === "conflict";
  return (
    <dialog ref={dialog} aria-label="Note editor" onCancel={(e) => { e.preventDefault(); void close(); }}
      onClick={(e) => { if (e.target === dialog.current) void close(); }}
      className="m-auto w-[min(92vw,42rem)] max-w-none rounded-2xl bg-white text-light-textPrimary shadow-xl backdrop:bg-black/40 dark:bg-dark-backgroundColor dark:text-dark-textPrimary">
      <div className="flex max-h-[90dvh] flex-col p-4 sm:p-6">
        <div className="mb-3 flex items-center gap-1">
          <span role="status" className="mr-auto flex items-center gap-1 text-sm text-zinc-600 dark:text-zinc-300">
            {problem || status === "dirty" ? "Unsaved" : status === "pending" ? "Saving…" : draft.revision === null ? "New note" : <><MdCheck /> Saved</>}
          </span>
          <button type="button" className={iconButton} disabled={locked}
            aria-label={draft.pinned ? "Unpin note" : "Pin note"} title={draft.pinned ? "Unpin note" : "Pin note"}
            onClick={() => change({ pinned: !draft.pinned })}>
            {draft.pinned ? <MdPushPin size={21} className="text-light-buttonPrimary dark:text-violet-400" /> : <MdOutlinePushPin size={21} />}
          </button>
          <button type="button" className={iconButton} disabled={busy || status === "conflict"} aria-label="Close note" onClick={close}><MdClose size={22} /></button>
        </div>
        <input autoFocus aria-label="Note title" maxLength={255} placeholder="Title" value={draft.title}
          readOnly={locked} onChange={(e) => change({ title: e.target.value })}
          className="mb-3 w-full bg-transparent text-2xl font-bold tracking-tight" />
        <textarea aria-label="Note body" maxLength={100000} placeholder="Start writing…" value={draft.body}
          readOnly={locked} onChange={(e) => change({ body: e.target.value })}
          className="h-[42dvh] min-h-16 w-full resize-none bg-transparent leading-7" />
        <NoteTags tags={draft.tags} suggestions={suggestions} disabled={locked}
          onChange={(tags) => change({ tags })} />
        {problem && !confirmDiscard && (
          <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <p className="w-full text-rose-600 dark:text-rose-400">{status === "conflict" ? "This note changed elsewhere. Save your edits as a separate note." : "Couldn’t save. Your edits are still here."}</p>
            <button type="button" className="font-semibold underline" onClick={() => {
              if (status === "conflict") {
                latest.current = { ...latest.current, noteId: newNote().noteId, revision: null };
              }
              if (autosave) void flush();
              else void saveAndClose();
            }}>{status === "conflict" ? "Save a copy" : "Retry"}</button>
            <button type="button" className="underline" onClick={() => onClose(true)}>Discard changes</button>
          </div>
        )}
        <footer className="mt-4 flex flex-wrap items-center gap-3 border-t border-light-borderPrimary pt-3 text-sm dark:border-dark-borderSecondary">
          {confirmDiscard ? (
            <>
              <span className="mr-auto">Discard unsaved changes?</span>
              <button type="button" onClick={() => setConfirmDiscard(false)}>Keep editing</button>
              <button type="button" className="font-semibold text-rose-600 dark:text-rose-400" onClick={() => onClose()}>Discard</button>
            </>
          ) : confirmDelete ? (
            <>
              <span className="mr-auto">Delete this note?</span>
              <button type="button" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button type="button" disabled={busy} className="rounded-lg bg-rose-600 px-4 py-2 text-white" onClick={deleteNote}>Delete</button>
            </>
          ) : (
            <>
              {draft.revision !== null && <button type="button" disabled={busy || status !== "clean"} aria-label="Delete note" title="Delete note"
                className={iconButton + " hover:text-rose-600"} onClick={() => setConfirmDelete(true)}><MdOutlineDelete size={21} /></button>}
              <button type="button" disabled={busy || status === "conflict" || (!autosave && empty)} className="ml-auto rounded-lg bg-light-buttonPrimary px-5 py-2.5 font-semibold text-white disabled:opacity-50 dark:bg-dark-buttonPrimary" onClick={saveAndClose}>
                {autosave || (status === "clean" && draft.revision !== null) ? "Done" : "Save"}
              </button>
            </>
          )}
        </footer>
      </div>
    </dialog>
  );
}
