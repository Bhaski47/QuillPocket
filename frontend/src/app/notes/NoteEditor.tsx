import { useGeneral } from "@/provider/GeneralProvider";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  MdCheck,
  MdOutlineDelete,
  MdOutlinePushPin,
  MdPushPin,
  MdClose,
} from "react-icons/md";
import { isConflict, newNote, type NotesApi, type Note } from "./api";
import Writing from "./Writing";
import Palette from "./Palette";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import { overlayContent } from "@/components/OverlayStyles";
import { usePreferences } from "./preferences";
import {
  LuArchive,
  LuCopy,
  LuMaximize2,
  LuMinimize2,
  LuPalette,
  LuUndo2,
} from "react-icons/lu";
import NoteTags from "./NoteTags";
import { toast } from "@/utils/toast";

type Props = {
  api: NotesApi;
  initial: Note;
  focusTags: boolean;
  autosave: boolean;
  suggestions: string[];
  onSaved: (note: Note) => void;
  onClose: (reload?: boolean) => void;
};

const iconButton =
  "grid size-10 place-items-center rounded-lg hover:bg-zinc-500/10 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-40";

export default function NoteEditor({
  api,
  initial,
  focusTags,
  autosave,
  suggestions,
  onSaved,
  onClose: finish,
}: Props) {
  const { prefs: general } = useGeneral();
  const [prefs] = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const [palette, setPalette] = useState(false);
  const [message, setMessage] = useState("");
  const trash = initial.collection === "TRASH";
  const dialog = useRef<HTMLDialogElement>(null);
  function onClose(reload?: boolean) {
    const node = dialog.current;
    if (
      !node ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finish(reload);
      return;
    }
    // Keep the native modal mounted for its short exit, without accepting more edits.
    node.inert = true;
    node.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" },
    ).onfinish = () => finish(reload);
  }
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState<
    "clean" | "dirty" | "pending" | "failed" | "conflict"
  >("clean");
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
        if (
          sent.revision === null &&
          !sent.title.trim() &&
          !sent.body.trim() &&
          !sent.tags.length
        ) {
          setStatus("clean");
          return true;
        }
        if (sent.body.length > 100000 || (sent.html?.length ?? 0) > 1500000)
          throw new Error("Too long");
        const result = await api.saveNote(sent);
        saved.current = result;
        latest.current =
          latest.current === sent
            ? result
            : { ...latest.current, revision: result.revision };
        setDraft(latest.current);
        onSaved(result);
        if (!autosave && latest.current !== result) {
          setStatus("dirty");
          return false;
        }
      }
      window.clearTimeout(timer.current);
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
      saving.current = drain().finally(() => {
        saving.current = null;
      });
    }
    return saving.current;
  }

  function change(patch: Partial<Note>) {
    latest.current = { ...latest.current, ...patch };
    setDraft(latest.current);
    if (status === "conflict") return;
    if (!saving.current) {
      const original = saved.current;
      const next = latest.current;
      const unchanged =
        next.html === original.html &&
        next.color === original.color &&
        next.title === original.title &&
        next.body === original.body &&
        next.pinned === original.pinned &&
        next.tags.length === original.tags.length &&
        next.tags.every((tag, index) => tag === original.tags[index]);
      if (unchanged) latest.current = original;
      if (unchanged || !autosave) {
        setStatus(unchanged ? "clean" : "dirty");
        return;
      }
    }
    if (!autosave) {
      setStatus("dirty");
      return;
    }
    setStatus("pending");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 550);
  }

  // Client-side Back navigation can unmount the modal before the debounce expires.
  const flushOnLeave = useEffectEvent(() => {
    if (autosave && status === "pending" && latest.current !== saved.current)
      void flush();
  });

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (!disabled && status !== "conflict") void flush();
    }
  });
  const back = useEffectEvent(() => close());
  useEffect(() => {
    const node = dialog.current!;
    const viewport = window.visualViewport;
    let frame = 0;
    function fit() {
      // Leave pinch zoom and panning to the browser.
      if (!viewport || viewport.scale !== 1) return;
      const height = Math.round(viewport.height);
      node.style.setProperty("--viewport", height + "px");
      node.style.setProperty("--offset", Math.round(viewport.offsetTop) + "px");
      // A shortened visual viewport ends at the keyboard, above the home indicator.
      if (height < innerHeight - 1) node.style.setProperty("--footer-inset", "0px");
      else node.style.removeProperty("--footer-inset");
    }
    function scheduleFit() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    }
    fit();
    node.showModal();
    viewport?.addEventListener("resize", scheduleFit);
    viewport?.addEventListener("scroll", scheduleFit);
    if (!trash && (focusTags || initial.revision === null)) {
      const field = focusTags ? '[aria-label="Add note tag"]' : ".note-title";
      node.querySelector<HTMLInputElement>(field)?.focus({ preventScroll: true });
    }
    const mark = () =>
      history.pushState(
        { ...history.state, noteDialog: true },
        "",
        location.href,
      );
    if (!history.state?.noteDialog) mark();
    function saveKey(e: KeyboardEvent) {
      shortcut(e);
    }
    window.addEventListener("keydown", saveKey);
    function pop() {
      mark();
      back();
    }
    window.addEventListener("popstate", pop);
    return () => {
      window.clearTimeout(timer.current);
      flushOnLeave();
      window.removeEventListener("popstate", pop);
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", saveKey);
      node.close();
      // React can immediately reopen the same dialog during effect replay.
      queueMicrotask(() => {
        if (!node.open && history.state?.noteDialog) history.back();
      });
    };
  }, [focusTags, trash, initial.revision]);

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
    if (status === "pending" && saving.current) return void saveAndClose();
    if (!autosave || status === "failed") return setConfirmDiscard(true);
    void saveAndClose();
  }

  async function saveAndClose() {
    if (busy) return;
    setConfirmDiscard(false);
    setBusy(true);
    if (await flush()) onClose();
    else setBusy(false);
  }

  async function move(target: "ACTIVE" | "TRASH" | "ARCHIVE") {
    setBusy(true);
    try {
      await api.moveNote(saved.current, target);
      onClose(true);
    } catch (error) {
      setConfirmDelete(false);
      if (isConflict(error)) setStatus("conflict");
      else toast.error("Couldn’t move note", "Please try again.");
      setBusy(false);
    }
  }

  const locked = busy || confirmDelete || confirmDiscard;
  const empty =
    draft.revision === null &&
    !draft.title.trim() &&
    !draft.body.trim() &&
    !draft.tags.length;
  const problem = status === "failed" || status === "conflict";
  const disabled = locked || trash;
  const count = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const tooLong =
    draft.body.length > 100000 || (draft.html?.length ?? 0) > 1500000;
  return (
    <dialog
      ref={dialog}
      aria-label="Note editor"
      data-color={draft.color}
      onCancel={(e) => {
        e.preventDefault();
        if (palette) {
          setPalette(false);
          return;
        }
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      className={
        "note-editor " +
        prefs.width +
        " " +
        prefs.font +
        (expanded ? " expanded" : "")
      }
    >
      <div className="editor-frame">
        <header>
          <button
            className={iconButton}
            disabled={busy || status === "conflict"}
            aria-label="Close note"
            onClick={close}
          >
            <MdClose size={22} />
          </button>
          <span
            role="status"
            className="mr-auto flex items-center gap-1 text-sm"
            aria-atomic="true"
          >
            <span className="flex items-center gap-1" data-state={status}>
              {trash ? (
                "Trash"
              ) : problem ? (
                "Failed"
              ) : status === "dirty" ? (
                "Unsaved"
              ) : status === "pending" ? (
                "Saving…"
              ) : draft.revision === null ? (
                "New note"
              ) : (
                <>
                  <MdCheck aria-hidden />
                  Saved
                </>
              )}
            </span>
          </span>
          <button
            className={iconButton + " expand"}
            aria-label={expanded ? "Exit fullscreen" : "Fullscreen"}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <LuMinimize2 /> : <LuMaximize2 />}
          </button>
          {!trash && (
            <>
              <button
                className={iconButton}
                disabled={locked}
                aria-label={draft.pinned ? "Unpin note" : "Pin note"}
                onClick={() => change({ pinned: !draft.pinned })}
              >
                {draft.pinned ? (
                  <MdPushPin className="accent" size={21} />
                ) : (
                  <MdOutlinePushPin size={21} />
                )}
              </button>
              {!confirmDelete && !confirmDiscard && (
                <button
                  className="primary"
                  disabled={
                    busy || status === "conflict" || (!autosave && empty)
                  }
                  onClick={saveAndClose}
                >
                  {autosave || (status === "clean" && draft.revision !== null)
                    ? "Done"
                    : "Save"}
                </button>
              )}
            </>
          )}
        </header>
        <div className="editor-scroll">
          <div className="paper">
            <input
              aria-label="Note title"
              maxLength={255}
              placeholder="Title"
              value={draft.title}
              readOnly={disabled}
              onChange={(e) => change({ title: e.target.value })}
              className="note-title"
            />
            <NoteTags
              tags={draft.tags}
              suggestions={suggestions}
              disabled={disabled}
              onChange={(tags) => change({ tags })}
              onSave={() => { if (!disabled && status !== "conflict") void flush(); }}
            />
            <Writing initial={initial} locked={disabled} onChange={change} />
          </div>
        </div>
        {tooLong && (
          <p role="alert">
            Shorten this note to 100,000 characters and 1.5 MB of formatting.
          </p>
        )}
        {problem && !confirmDiscard && (
          <div role="alert" className="feedback">
            <p>
              {status === "conflict"
                ? "This note changed elsewhere. Save your edits as a separate note."
                : "Couldn’t save. Your edits are still here."}
            </p>
            <button
              disabled={busy}
              onClick={() => {
                if (status === "conflict")
                  latest.current = {
                    ...latest.current,
                    noteId: newNote().noteId,
                    revision: null,
                    collection: "ACTIVE",
                  };
                if (autosave) void flush();
                else void saveAndClose();
              }}
            >
              {status === "conflict" ? "Save a copy" : "Retry"}
            </button>
            <button onClick={() => onClose(true)}>Discard changes</button>
          </div>
        )}
        <footer>
          {confirmDiscard ? (
            <>
              <span>Save your changes?</span>
              <button onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </button>
              <button className="danger" onClick={() => onClose()}>
                Discard
              </button>
              <button className="primary" onClick={saveAndClose}>
                Save
              </button>
            </>
          ) : confirmDelete ? (
            <>
              <span>Move to trash?</span>
              <button disabled={busy} onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                className="danger"
                disabled={busy}
                onClick={() => move("TRASH")}
              >
                Delete
              </button>
            </>
          ) : (
            <>
              <button
                className={iconButton}
                aria-label="Copy note"
                title="Copy note"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      [draft.title, draft.body].filter(Boolean).join("\n\n"),
                    );
                    setMessage("Copied");
                  } catch {
                    setMessage("Copy failed");
                  }
                  setTimeout(() => setMessage(""), 2200);
                }}
              >
                <LuCopy />
              </button>
              {!trash && (
                <Popover
                  isOpen={palette && !locked}
                  onOpenChange={setPalette}
                  portalContainer={dialog.current ?? undefined}
                  placement="top-start"
                  offset={6}
                  containerPadding={12}
                  shouldFlip
                  shouldBlockScroll={false}
                  classNames={{ base: "overlay-dialog" }}
                  disableAnimation
                >
                  <PopoverTrigger>
                    <Button
                      isIconOnly
                      variant="light"
                      className={iconButton}
                      isDisabled={locked}
                      aria-label="Change colour"
                      title="Change colour"
                    >
                      <LuPalette />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent aria-label="Note colour" className={overlayContent + " note-menu"}>
                    <Palette
                      value={draft.color}
                      choose={(color) => {
                        change({ color });
                        setPalette(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              )}
              <span className="mr-auto" aria-live="polite">
                {message || count + (count === 1 ? " word" : " words")}
              </span>
              {draft.revision !== null && (
                <>
                  <button
                    className={iconButton}
                    disabled={busy || status !== "clean"}
                    title={
                      initial.collection === "ACTIVE" ? "Archive" : "Restore"
                    }
                    aria-label={
                      initial.collection === "ACTIVE"
                        ? "Archive note"
                        : "Restore note"
                    }
                    onClick={() =>
                      move(
                        initial.collection === "ACTIVE" ? "ARCHIVE" : "ACTIVE",
                      )
                    }
                  >
                    {initial.collection === "ACTIVE" ? (
                      <LuArchive />
                    ) : (
                      <LuUndo2 />
                    )}
                  </button>
                  {!trash && (
                    <button
                      disabled={busy || status !== "clean"}
                      className={iconButton}
                      aria-label="Delete note"
                      title="Move to trash"
                      onClick={() => general.confirmDelete ? setConfirmDelete(true) : move("TRASH")}
                    >
                      <MdOutlineDelete size={21} />
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </footer>
      </div>
    </dialog>
  );
}
