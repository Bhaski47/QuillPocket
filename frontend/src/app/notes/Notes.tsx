"use client";

import { useGeneral } from "@/provider/GeneralProvider";
import dynamic from "next/dynamic";
import { useMediaQuery } from "react-responsive";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import type { NoteEditorHandle } from "./NoteEditor";
import {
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

function EditorLoadingCard() {
  return (
    <div role="status" aria-label="Loading note editor" className="note-modal-loading-card">
      <span className="size-7 rounded-full border-[3px] border-zinc-400/40 border-t-current motion-safe:animate-spin" />
    </div>
  );
}

const NoteEditor = dynamic(() => import("./NoteEditor"), {
  ssr: false,
  loading: EditorLoadingCard,
});

type EditorModalState =
  | { phase: "closed" }
  | { phase: "loading"; requestId: number; focusTags: boolean }
  | { phase: "open"; requestId: number; note: Note; focusTags: boolean }
  | { phase: "closing"; requestId: number; note: Note | null; focusTags: boolean; reload: boolean };

const NOTE_CLOSE_FALLBACK_MS = 320;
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
  const [modal, setModal] = useState<EditorModalState>({ phase: "closed" });
  const [deletion, setDeletion] = useState<{ note: Preview; action: "PURGE" | "TRASH" } | null>(null);
  const permanent = deletion?.action === "PURGE";
  const createButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const modalRootRef = useRef<HTMLDivElement>(null);
  const editorHandleRef = useRef<NoteEditorHandle>(null);
  const requestIdRef = useRef(0);
  const loaded = useRef("");
  const changed = useRef(false);
  const isModalActive = modal.phase !== "closed";
  const isEditorOpen = modal.phase === "open";
  const opening = modal.phase === "loading";

  // Flip backdrop & editor enter attributes on separate rAF ticks so the single
  // backdrop blurs sidebar + main content together on frame 1 and stays completely
  // steady through loading -> open, while the editor card fades/lifts smoothly in.
  useEffect(() => {
    if (!isModalActive) return;
    const node = modalRootRef.current;
    if (!node) return;
    const r1 = requestAnimationFrame(() => {
      node.setAttribute("data-backdrop-entered", "true");
    });
    return () => cancelAnimationFrame(r1);
  }, [isModalActive]);

  useEffect(() => {
    if (modal.phase !== "open") return;
    const node = modalRootRef.current;
    if (!node) return;
    const r1 = requestAnimationFrame(() => {
      node.setAttribute("data-backdrop-entered", "true");
      node.setAttribute("data-editor-entered", "true");
    });
    return () => cancelAnimationFrame(r1);
  }, [modal.phase]);

  const closeModal = useCallback((reloadAfter?: boolean) => {
    if (modal.phase === "closed" || modal.phase === "closing" ||
        modal.requestId !== requestIdRef.current) return;

    requestIdRef.current += 1;
    setBusy(false);
    const reload = Boolean(reloadAfter || changed.current);
    changed.current = false;
    setModal({
      phase: "closing",
      // Keep the same editor mounted until its exit finishes.
      requestId: modal.requestId,
      note: modal.phase === "open" ? modal.note : null,
      focusTags: modal.focusTags,
      reload,
    });
  }, [modal]);

  useEffect(() => {
    if (modal.phase !== "closing") return;
    const node = modalRootRef.current;
    const layers = node?.querySelectorAll(".note-modal-backdrop, .note-editor");
    const transitions = Array.from(layers ?? []).flatMap((layer) =>
      layer.getAnimations().filter((animation) => animation instanceof CSSTransition),
    );

    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(timer);
      setModal((current) => current === modal ? { phase: "closed" } : current);
      if (modal.reload) {
        setPage(0);
        setRefresh((n) => n + 1);
      }
    };
    const timer = window.setTimeout(finish, NOTE_CLOSE_FALLBACK_MS);
    void Promise.allSettled(transitions.map((transition) => transition.finished)).then(finish);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [modal]);

  // Open a newly moved note when navigated via the "View Note" toast action (/notes?note=<id>).
  const deepLinkHandledRef = useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const noteId = params.get("note");
    if (!noteId) return;
    deepLinkHandledRef.current = true;
    params.delete("note");
    const nextSearch = params.toString();
    const cleanUrl = window.location.pathname + (nextSearch ? `?${nextSearch}` : "") + window.location.hash;
    window.history.replaceState(window.history.state, "", cleanUrl);

    const reqId = ++requestIdRef.current;
    const frame = requestAnimationFrame(() => {
      setBusy(true);
      setModal({ phase: "loading", requestId: reqId, focusTags: false });
      api
        .readNote({ noteId, title: "", body: "", pinned: false, tags: [], revision: null })
        .then((full) => {
          if (requestIdRef.current !== reqId) return;
          setModal({ phase: "open", requestId: reqId, note: full, focusTags: false });
        })
        .catch(() => {
          if (requestIdRef.current !== reqId) return;
          setModal({ phase: "closed" });
          toast.error("Couldn’t open note", "The note may have been deleted or moved.");
        })
        .finally(() => {
          if (requestIdRef.current === reqId) setBusy(false);
        });
    });
    return () => cancelAnimationFrame(frame);
  }, [api]);

  // Fit single viewport-level Notes modal shell to visualViewport (software keyboard safe).
  useEffect(() => {
    if (!isModalActive) return;
    const root = modalRootRef.current;
    if (!root) return;
    const viewport = window.visualViewport;
    let frame = 0;
    function fit() {
      if (!viewport || viewport.scale !== 1 || !root) return;
      const height = Math.round(viewport.height);
      root.style.setProperty("--viewport", height + "px");
      root.style.setProperty("--offset", Math.round(viewport.offsetTop) + "px");
      if (height < innerHeight - 1) root.style.setProperty("--footer-inset", "0px");
      else root.style.removeProperty("--footer-inset");
    }
    function scheduleFit() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    }
    fit();
    viewport?.addEventListener("resize", scheduleFit);
    viewport?.addEventListener("scroll", scheduleFit);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
    };
  }, [isModalActive]);

  // Make background app (sidebar + main) inert while the single modal overlay is open.
  useEffect(() => {
    if (!isModalActive) return;
    const sidebar = document.getElementById("app-sidebar");
    const main = document.querySelector("main");
    if (sidebar) sidebar.inert = true;
    if (main) main.inert = true;
    return () => {
      if (sidebar) sidebar.inert = false;
      if (main) main.inert = false;
    };
  }, [isModalActive]);

  // Escape cancels loading cleanly while the spinner is visible inside the shared backdrop.
  useEffect(() => {
    if (modal.phase !== "loading") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal.phase, closeModal]);

  useEffect(() => {
    if (isModalActive || !opener.current) return;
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
  }, [isModalActive]);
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
          const includeTags = loaded.current !== key;
          const baseParams = {
            page,
            term: query.trim(),
            tag,
            sort: prefs.sort,
            includeTags,
          };
          // Preserve access to any previously archived notes by seamlessly merging
          // them into the Active view without modifying backend records.
          const [result, archivedResult] =
            collection === "ACTIVE"
              ? await Promise.all([
                  api.loadNotes({ ...baseParams, collection: "ACTIVE" }, controller.signal),
                  api.loadNotes({ ...baseParams, collection: "ARCHIVE" }, controller.signal).catch(() => ({
                    items: [] as Preview[],
                    more: false,
                    tags: null as string[] | null,
                    suggestions: null as string[] | null,
                  })),
                ])
              : [
                  await api.loadNotes({ ...baseParams, collection }, controller.signal),
                  null,
                ];
          if (controller.signal.aborted) return;
          const mergedTags =
            result.tags || archivedResult?.tags
              ? Array.from(new Set([...(result.tags ?? []), ...(archivedResult?.tags ?? [])])).sort()
              : null;
          if (mergedTags) {
            setTags(mergedTags);
            setSuggestions(
              Array.from(
                new Set([
                  ...(result.suggestions ?? result.tags ?? []),
                  ...(archivedResult?.suggestions ?? archivedResult?.tags ?? []),
                ]),
              ).sort(),
            );
            setTagsReady(true);
            loaded.current = key;
            if (tag && !mergedTags.includes(tag)) setTag("");
          }
          const incoming = archivedResult
            ? [...result.items, ...archivedResult.items]
            : result.items;
          const sortNotes = (list: Preview[]) => {
            if (!archivedResult || archivedResult.items.length === 0) return list;
            return [...list].sort((a, b) => {
              if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
              if (prefs.sort === "TITLE") return a.title.localeCompare(b.title);
              if (prefs.sort === "OLDEST") return (a.updatedAt ?? "").localeCompare(b.updatedAt ?? "");
              return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
            });
          };
          setItems((prev) => {
            const base = page ? prev : [];
            const deduped = [...base];
            for (const item of incoming) {
              if (!deduped.some((existing) => existing.noteId === item.noteId)) {
                deduped.push(item);
              }
            }
            return sortNotes(deduped);
          });
          setMore(result.more || Boolean(archivedResult?.more));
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
    const isOpening = action === "open" || action === "tags";
    if (isOpening) {
      opener.current =
        document.activeElement?.closest("article")?.querySelector("button") ??
        null;
      const reqId = ++requestIdRef.current;
      const wantTags = action === "tags";
      setBusy(true);
      // Immediately show the SINGLE viewport-level backdrop (covering sidebar + content).
      setModal({ phase: "loading", requestId: reqId, focusTags: wantTags });
      try {
        const full = await api.readNote(n);
        // Ignore stale responses if the user already closed or opened another note.
        if (requestIdRef.current !== reqId) return;
        setModal({ phase: "open", requestId: reqId, note: full, focusTags: wantTags });
      } catch {
        if (requestIdRef.current !== reqId) return;
        setModal({ phase: "closing", requestId: reqId, note: null, focusTags: wantTags, reload: false });
        toast.error(
          "Couldn’t update notes",
          "Check your connection or reopen the latest version.",
        );
        reload();
      } finally {
        if (requestIdRef.current === reqId) setBusy(false);
      }
      return;
    }

    setBusy(true);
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
        disabled={busy || isEditorOpen || opening}
        onCreate={() => {
          switchTo("ACTIVE");
          const reqId = ++requestIdRef.current;
          opener.current = createButton.current;
          setModal({ phase: "open", requestId: reqId, note: newNote(), focusTags: false });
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
            collection === "ACTIVE" ? "All notes" : collections.TRASH[0],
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
      {isModalActive &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={modalRootRef}
            className="notes-app note-modal-root"
            data-phase={modal.phase}
          >
            <div
              className="note-modal-backdrop"
              aria-hidden="true"
              onClick={() => {
                if (modal.phase === "loading") {
                  closeModal(false);
                } else if (modal.phase === "open") {
                  editorHandleRef.current?.requestClose();
                }
              }}
            />
            <div className="note-modal-positioner">
              {modal.phase === "loading" && <EditorLoadingCard />}
              {(modal.phase === "open" || modal.phase === "closing") && modal.note && (
                <NoteEditor
                  key={modal.requestId}
                  editorRef={editorHandleRef}
                  api={api}
                  initial={modal.note}
                  focusTags={modal.focusTags}
                  autosave={autosave}
                  suggestions={suggestions}
                  isClosing={modal.phase === "closing"}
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
                  onClose={(force) => closeModal(force)}
                />
              )}
            </div>
          </div>,
          document.body,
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
