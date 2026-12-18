"use client";

import { useGeneral } from "@/provider/GeneralProvider";
import dynamic from "next/dynamic";
import { useMediaQuery } from "react-responsive";
import { useEffect, useState, useMemo, useRef } from "react";
import {
  LuArchive,
  LuCopy,
  LuEllipsis,
  LuNotebookPen,
  LuTags,
  LuTrash2,
  LuUndo2,
} from "react-icons/lu";
import { MdOutlinePushPin, MdPushPin } from "react-icons/md";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import { toast } from "@/utils/toast";
import {
  createNotesApi,
  newNote,
  type Note,
  type Preview,
  type Collection,
} from "./api";
import { usePreferences } from "./preferences";
import { collections, NotesFilters, NotesHeading } from "./NotesControls";
import { NoteCardSkeletons } from "./NotesLoading";
import { tagColor } from "@/utils/tags";
import Palette from "./Palette";
import "./notes.css";

function excerpt(note: Preview, start: number, end: number) {
  const parts = [];
  let cursor = start;
  for (const [from, to] of note.checkedRanges ?? []) {
    if (to <= start || from >= end) continue;
    if (from > cursor) parts.push(note.body.slice(cursor, from));
    parts.push(<s key={from}>{note.body.slice(Math.max(cursor, from), Math.min(to, end))}</s>);
    cursor = Math.min(to, end);
  }
  parts.push(note.body.slice(cursor, end));
  return parts;
}

function EditorLoading() {
  return (
    <div role="status" aria-label="Loading note editor" className="editor-loading">
      <span className="size-8 rounded-full border-[3px] border-zinc-400/40 border-t-current motion-safe:animate-spin" />
    </div>
  );
}

const NoteEditor = dynamic(() => import("./NoteEditor"), {
  ssr: false,
  loading: EditorLoading,
});
type Action =
  "open" | "tags" | "duplicate" | "pin" | "color" | Collection | "PURGE";

function Card({
  note,
  collection,
  act,
  busy,
  shortViewport,
}: {
  note: Preview;
  collection: Collection;
  act: (action: Action, color?: string) => void;
  busy: boolean;
  shortViewport: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const firstLine = note.body.trim().split("\n")[0];
  const name = note.title.trim() || firstLine || "Untitled";
  const { prefs } = useGeneral();
  const date = new Date(note.updatedAt + "Z");
  const timestamp = date.toLocaleString(prefs.dateFormat === "DD/MM/YYYY" ? "en-GB" : "en-US", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "numeric", minute: "2-digit", hourCycle: prefs.timeFormat === "24" ? "h23" : "h12",
  });
  const start = note.body.length - note.body.trimStart().length;
  const titleEnd = start + (note.title.trim() ? 0 : name.length);
  const bodyStart = note.body.length - note.body.slice(titleEnd).trimStart().length;
  const trash = collection === "TRASH";
  const tags = note.tags || [];
  function choose(action: Action, color?: string) {
    setMenuOpen(false);
    act(action, color);
  }
  return (
    <article data-color={note.color}>
      <button
        className="note-open"
        aria-label={"Open " + name}
        disabled={busy}
        onClick={() => act("open")}
      >
        <strong>{note.title.trim() || !note.body.trim() ? name : excerpt(note, start, titleEnd)}</strong>
        <span className="excerpt-space">
          <span className="excerpt">{excerpt(note, bodyStart, note.body.length)}</span>
        </span>
        <span className="card-foot">
          {tags.slice(0, 2).map((tag) => (
            <span className="note-chip" style={tagColor(tag)} key={tag}>
              #{tag}
            </span>
          ))}
          {tags.length > 2 && <span className="tag-extra">+{tags.length - 2}</span>}
          {tags.length > 1 && <span className="tag-extra-mobile">+{tags.length - 1}</span>}
          <time dateTime={date.toISOString()} title={timestamp}>
            {timestamp}
          </time>
        </span>
      </button>
      <div className="card-tools">
        {trash ? (
          <button
            title="Restore"
            aria-label={"Restore " + name}
            disabled={busy}
            onClick={() => act("ACTIVE")}
          >
            <LuUndo2 />
          </button>
        ) : (
          <button
            title={note.pinned ? "Unpin" : "Pin"}
            aria-label={(note.pinned ? "Unpin " : "Pin ") + name}
            disabled={busy}
            onClick={() => act("pin")}
          >
            {note.pinned ? (
              <MdPushPin className="accent" />
            ) : (
              <MdOutlinePushPin />
            )}
          </button>
        )}
        <Popover
          isOpen={menuOpen}
          onOpenChange={setMenuOpen}
          placement={shortViewport ? "right" : "bottom-end"}
          offset={6}
          containerPadding={12}
          shouldFlip
          shouldCloseOnScroll={false}
          classNames={{ base: "overlay-dialog" }}
          disableAnimation
        >
          <PopoverTrigger>
            <Button isIconOnly variant="light" isDisabled={busy} aria-label={"Actions for " + name}>
              <LuEllipsis />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            aria-label={"Actions for " + name}
            className={overlayContent + " note-menu"}
          >
            {trash ? (
              <>
                <Button variant="light" className={overlayOption} onPress={() => choose("ACTIVE")}>
                  <LuUndo2 />
                  Restore
                </Button>
                <Button variant="light" color="danger" className={overlayOption} onPress={() => choose("PURGE")}>
                  <LuTrash2 />
                  Delete permanently
                </Button>
              </>
            ) : (
              <>
                <Button variant="light" className={overlayOption} onPress={() => choose("duplicate")}>
                  <LuCopy />
                  Duplicate
                </Button>
                <Button variant="light" className={overlayOption} onPress={() => choose("tags")}>
                  <LuTags />
                  Manage tags
                </Button>
                <Palette value={note.color} choose={(color) => choose("color", color)} />
                <Button
                  variant="light"
                  className={overlayOption}
                  onPress={() => choose(collection === "ACTIVE" ? "ARCHIVE" : "ACTIVE")}
                >
                  <LuArchive />
                  {collection === "ACTIVE" ? "Archive" : "Restore"}
                </Button>
                <Button variant="light" color="danger" className={overlayOption} onPress={() => choose("TRASH")}>
                  <LuTrash2 />
                  Move to trash
                </Button>
              </>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </article>
  );
}

export default function Notes({
  autosave,
  account,
}: {
  autosave: boolean;
  account: string;
}) {
  const { prefs: general } = useGeneral();
  const shortViewport = useMediaQuery({ maxHeight: 480 });
  const [locked, setLocked] = useState(false);
  const api = useMemo(() => createNotesApi(account, setLocked), [account]);
  useEffect(() => {
    function check() {
      if (!document.hidden) void api.checkSession();
    }
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [api]);
  const [prefs] = usePreferences();
  const [collection, setCollection] = useState<Collection>("ACTIVE");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [tagsReady, setTagsReady] = useState(false);
  const [items, setItems] = useState<Preview[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [editor, setEditor] = useState<Note | null>(null);
  const [focusTags, setFocusTags] = useState(false);
  const [deletion, setDeletion] = useState<{ note: Preview; action: "PURGE" | "TRASH" } | null>(null);
  const permanent = deletion?.action === "PURGE";
  const createButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const loaded = useRef("");
  const changed = useRef(false);
  useEffect(() => {
    if (editor || !opener.current) return;
    const target = opener.current;
    opener.current = null;
    function restore() {
      if (document.activeElement === document.body || !document.activeElement) {
        (target.isConnected ? target : createButton.current)?.focus({
          preventScroll: true,
        });
      }
    }
    const frame = requestAnimationFrame(restore);
    window.addEventListener("popstate", restore, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", restore);
    };
  }, [editor]);
  function reload() {
    setPage(0);
    setRefresh((n) => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    const key = collection + ":" + refresh;
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setFailed(false);
        try {
          const result = await api.loadNotes(
            {
              collection,
              page,
              term: query.trim(),
              tag,
              sort: prefs.sort,
              includeTags: loaded.current !== key,
            },
            controller.signal,
          );
          if (controller.signal.aborted) return;
          if (result.tags) {
            setTags(result.tags);
            setSuggestions(result.suggestions ?? result.tags);
            setTagsReady(true);
            loaded.current = key;
            if (tag && !result.tags.includes(tag)) setTag("");
          }
          setItems((prev) =>
            page
              ? [
                  ...prev,
                  ...result.items.filter(
                    (n) => !prev.some((old) => old.noteId === n.noteId),
                  ),
                ]
              : result.items,
          );
          setMore(result.more);
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      },
      query ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [collection, page, query, tag, prefs.sort, refresh, api]);

  function switchTo(next: Collection) {
    if (next !== collection) {
      setFailed(false);
      setMore(false);
      setItems([]);
      setTags([]);
      setTagsReady(false);
      setLoading(true);
    }
    setCollection(next);
    setPage(0);
    setQuery("");
    setTag("");
  }
  async function act(n: Preview, action: Action, color?: string) {
    if (busy) return;
    if (action === "open" || action === "tags")
      opener.current =
        document.activeElement?.closest("article")?.querySelector("button") ??
        null;
    setBusy(true);
    setOpening(action === "open" || action === "tags");
    try {
      if (
        action === "ARCHIVE" ||
        action === "ACTIVE" ||
        action === "TRASH" ||
        action === "PURGE"
      ) {
        await api.moveNote(n, action);
      } else {
        const full = await api.readNote(n);
        if (action === "open" || action === "tags") {
          setFocusTags(action === "tags");
          setEditor(full);
          return;
        }
        if (n.revision !== full.revision) throw new Error("Changed");
        if (action === "duplicate") {
          await api.saveNote({
            ...full,
            noteId: crypto.randomUUID(),
            revision: null,
            title: (full.title || "Untitled").slice(0, 248) + " (copy)",
          });
          switchTo("ACTIVE");
        } else
          await api.saveNote(
            action === "pin"
              ? { ...full, pinned: !full.pinned }
              : { ...full, color },
          );
      }
      reload();
    } catch {
      toast.error(
        "Couldn’t update notes",
        "Check your connection or reopen the latest version.",
      );
      reload();
    } finally {
      setOpening(false);
      setBusy(false);
    }
  }
  function group(label: string, notes: Preview[]) {
    if (!notes.length) return null;
    return (
      <section aria-label={label}>
        <h2>
          {label === "Pinned" && <MdPushPin />}
          {label}
        </h2>
        <div className={"note-cards " + prefs.view} key={prefs.view}>
          {notes.map((n) => (
            <Card
              key={n.noteId}
              collection={collection}
              note={n}
              busy={busy}
              shortViewport={shortViewport}
              act={(action, color) => {
                if (general.confirmDelete && (action === "TRASH" || action === "PURGE")) {
                  setDeletion({ note: n, action });
                } else {
                  void act(n, action, color);
                }
              }}
            />
          ))}
        </div>
      </section>
    );
  }
  return (
    <div className={"notes-app " + prefs.density}>
      <NotesHeading
        buttonRef={createButton}
        disabled={busy || !!editor}
        onCreate={() => {
          switchTo("ACTIVE");
          opener.current = createButton.current;
          setFocusTags(false);
          setEditor(newNote());
        }}
      />
      <NotesFilters
        collection={collection}
        query={query}
        tag={tag}
        tags={tags}
        loadingTags={loading && !tagsReady}
        onCollection={switchTo}
        onQuery={(value) => {
          setQuery(value);
          setPage(0);
        }}
        onTag={(value) => {
          setTag(value);
          setPage(0);
        }}
        onSort={() => setPage(0)}
      />
      {failed && (
        <div role="alert" className="mt-8">
          Couldn’t load notes.{" "}
          <button className="underline" onClick={reload}>
            Try again
          </button>
        </div>
      )}
      {items.length ? (
        <div aria-busy={loading}>
          {group(
            "Pinned",
            items.filter((n) => n.pinned),
          )}
          {group(
            collection === "ACTIVE" ? "All notes" : collections[collection][0],
            items.filter((n) => !n.pinned),
          )}
          {more && (
            <button
              className="primary mx-auto mt-6"
              disabled={loading || failed}
              onClick={() => setPage(page + 1)}
            >
              Load more
            </button>
          )}
        </div>
      ) : loading && !tagsReady ? (
        <NoteCardSkeletons view={prefs.view} />
      ) : !failed && (
        <div className="empty-state">
          <LuNotebookPen size={32} />
          <h2>
            {query || tag
              ? "No matching notes"
              : collection === "ACTIVE"
                ? "No notes yet"
                : collection === "ARCHIVE"
                  ? "No archived notes"
                  : "Trash is empty"}
          </h2>
          {query || tag ? (
            <button className="underline" onClick={() => switchTo(collection)}>
              Clear filters
            </button>
          ) : collection === "ACTIVE" ? (
            <p>Choose New Note to start writing.</p>
          ) : null}
        </div>
      )}
      {opening && <EditorLoading />}
      {editor && (
        <NoteEditor
          api={api}
          initial={editor}
          focusTags={focusTags}
          autosave={autosave}
          suggestions={suggestions}
          onSaved={(saved) => {
            // Don't leave a stale revision actionable between closing and the new page arriving.
            setItems((list) =>
              list.map((item) =>
                item.noteId === saved.noteId
                  ? {
                      ...item,
                      revision: saved.revision,
                      title: saved.title,
                      body: saved.body.slice(0, 280),
                      checkedRanges: saved.checkedRanges,
                      color: saved.color,
                      pinned: saved.pinned,
                      tags: saved.tags,
                      updatedAt: saved.updatedAt,
                    }
                  : item,
              ),
            );
            changed.current = true;
          }}
          onClose={(force) => {
            setEditor(null);
            if (force || changed.current) reload();
            changed.current = false;
          }}
        />
      )}
      {locked && (
        <dialog
          aria-label="Notes locked"
          className="purge session-lock"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={(e) => e.preventDefault()}
        >
          <h2>Notes locked</h2>
          <p>
            Sign back in to the original account in another tab to recover this
            session.
          </p>
          <button className="primary mt-4" onClick={() => api.checkSession()}>
            Check session
          </button>
          <a
            href="/notes"
            className="mt-4 block underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open current account in a new tab
          </a>
        </dialog>
      )}
      {deletion && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          className="purge"
          aria-label={permanent ? "Delete permanently" : "Move to trash"}
          onCancel={() => setDeletion(null)}
        >
          <h2>{permanent ? "Delete permanently?" : "Move to trash?"}</h2>
          <p>{permanent ? "This note can’t be recovered." : "You can restore this note from Trash."}</p>
          <div className="mt-5 flex justify-end gap-5">
            <button onClick={() => setDeletion(null)}>Cancel</button>
            <button
              className="danger"
              onClick={() => {
                void act(deletion.note, deletion.action);
                setDeletion(null);
              }}
            >
              {permanent ? "Delete permanently" : "Move to trash"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
