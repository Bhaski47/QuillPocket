"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useMemo, useRef, useId } from "react";
import {
  LuArchive,
  LuArrowUpDown,
  LuCopy,
  LuEllipsis,
  LuLayoutGrid,
  LuList,
  LuNotebookPen,
  LuPlus,
  LuSearch,
  LuTags,
  LuTrash2,
  LuUndo2,
  LuNotebook,
} from "react-icons/lu";
import { MdOutlinePushPin, MdPushPin } from "react-icons/md";
import { toast } from "@/utils/toast";
import {
  createNotesApi,
  newNote,
  type Note,
  type Preview,
  type Collection,
} from "./api";
import { options, usePreferences } from "./preferences";
import Palette from "./Palette";
import "./notes.css";

const NoteEditor = dynamic(() => import("./NoteEditor"), {
  ssr: false,
  loading: () => <p role="status">Opening editor…</p>,
});
const collections = {
  ACTIVE: ["Active", LuNotebook],
  ARCHIVE: ["Archive", LuArchive],
  TRASH: ["Trash", LuTrash2],
} as const;
type Action =
  "open" | "tags" | "duplicate" | "pin" | "color" | Collection | "PURGE";

function Card({
  note,
  collection,
  act,
  busy,
}: {
  note: Preview;
  collection: Collection;
  act: (action: Action, color?: string) => void;
  busy: boolean;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const name =
    note.title.trim() ||
    note.body.trim().split("\n")[0].slice(0, 60) ||
    "Untitled";
  const date = new Date(note.updatedAt + "Z");
  const trash = collection === "TRASH";
  const tags = note.tags || [];
  function choose(action: Action, color?: string) {
    menu.current?.hidePopover();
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
        <strong>{name}</strong>
        <span className="excerpt">
          {note.title.trim()
            ? note.body
            : note.body.trim().slice(name.length).trim()}
        </span>
        <span className="card-foot">
          {tags.slice(0, 2).map((tag) => (
            <span className="note-chip" key={tag}>
              #{tag}
            </span>
          ))}
          {tags.length > 2 && <span>+{tags.length - 2}</span>}
          <time dateTime={date.toISOString()} title={date.toLocaleString()}>
            {date.toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              ...(date.getFullYear() === new Date().getFullYear()
                ? { hour: "numeric", minute: "2-digit" }
                : { year: "numeric" }),
            })}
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
        <button
          popoverTarget={id}
          disabled={busy}
          aria-label={"Actions for " + name}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const box = menu.current!;
            box.style.left =
              Math.max(8, Math.min(innerWidth - 256, rect.right - 246)) + "px";
            box.style.top =
              Math.max(
                8,
                Math.min(rect.bottom, innerHeight - (trash ? 110 : 264)),
              ) + "px";
          }}
        >
          <LuEllipsis />
        </button>
      </div>
      <div className="note-menu" popover="auto" id={id} ref={menu}>
        {trash ? (
          <>
            <button onClick={() => choose("ACTIVE")}>
              <LuUndo2 />
              Restore
            </button>
            <button className="danger" onClick={() => choose("PURGE")}>
              <LuTrash2 />
              Delete permanently
            </button>
          </>
        ) : (
          <>
            <button onClick={() => choose("duplicate")}>
              <LuCopy />
              Duplicate
            </button>
            <button onClick={() => choose("tags")}>
              <LuTags />
              Manage tags
            </button>
            <Palette
              value={note.color}
              choose={(color) => choose("color", color)}
            />
            <button
              onClick={() =>
                choose(collection === "ACTIVE" ? "ARCHIVE" : "ACTIVE")
              }
            >
              <LuArchive />
              {collection === "ACTIVE" ? "Archive" : "Restore"}
            </button>
            <button className="danger" onClick={() => choose("TRASH")}>
              <LuTrash2 />
              Move to trash
            </button>
          </>
        )}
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
  const [prefs, update] = usePreferences();
  const [collection, setCollection] = useState<Collection>("ACTIVE");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [items, setItems] = useState<Preview[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Note | null>(null);
  const [focusTags, setFocusTags] = useState(false);
  const [purge, setPurge] = useState<Preview | null>(null);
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
    const key = collection + refresh;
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
      setItems([]);
      setTags([]);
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
              act={(action, color) =>
                action === "PURGE" ? setPurge(n) : void act(n, action, color)
              }
            />
          ))}
        </div>
      </section>
    );
  }
  return (
    <div className={"notes-app " + prefs.density}>
      <header className="flex items-start justify-between">
        <h1 className="text-2xl font-bold tracking-tight">NOTES</h1>
        <button
          className="primary"
          ref={createButton}
          disabled={busy || !!editor}
          onClick={() => {
            switchTo("ACTIVE");
            opener.current = createButton.current;
            setFocusTags(false);
            setEditor(newNote());
          }}
        >
          <LuPlus />
          New Note
        </button>
      </header>
      <nav aria-label="Note collections">
        {(Object.keys(collections) as Collection[]).map((key) => {
          const [label, Icon] = collections[key];
          return (
            <button
              key={key}
              aria-current={collection === key ? "page" : undefined}
              onClick={() => switchTo(key)}
            >
              <Icon />
              {label}
            </button>
          );
        })}
      </nav>
      <div className="browse">
        <label className="search">
          <LuSearch />
          <input
            type="search"
            placeholder="Search"
            maxLength={255}
            aria-label="Search notes"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label className="sort">
          <LuArrowUpDown />
          <select
            aria-label="Sort notes"
            value={prefs.sort}
            onChange={(e) => {
              setPage(0);
              update("sort", e.target.value);
            }}
          >
            {Object.entries(options.sort).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="view">
          {(
            [
              ["grid", LuLayoutGrid],
              ["list", LuList],
            ] as const
          ).map(([key, Icon]) => (
            <button
              key={key}
              title={options.view[key] + " view"}
              aria-label={options.view[key] + " view"}
              aria-pressed={prefs.view === key}
              onClick={() => update("view", key)}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      {tags.length > 0 && (
        <div className="filters" role="group" aria-label="Filter notes by tag">
          {["", ...tags.slice(0, 6)].map((t) => (
            <button
              key={t}
              aria-pressed={tag === t}
              onClick={() => {
                setPage(0);
                setTag(t);
              }}
            >
              {t ? "#" + t : "All tags"}
            </button>
          ))}
          {tags.length > 1 && (
            <select
              className={tags.length <= 6 ? "narrow-tags" : ""}
              aria-label="More tags"
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
                setPage(0);
              }}
            >
              <option value="">More tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {failed ? (
        <div role="alert" className="mt-8">
          Couldn’t load notes.{" "}
          <button className="underline" onClick={reload}>
            Try again
          </button>
        </div>
      ) : items.length ? (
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
              disabled={loading}
              onClick={() => setPage(page + 1)}
            >
              Load more
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="skeleton" role="status">
          Loading notes…
        </div>
      ) : (
        <div className="empty">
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
      {editor && (
        <NoteEditor
          api={api}
          initial={editor}
          focusTags={focusTags}
          autosave={autosave}
          suggestions={tags}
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
      {purge && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          className="purge"
          aria-label="Delete permanently"
          onCancel={() => setPurge(null)}
        >
          <h2>Delete permanently?</h2>
          <p>This note can’t be recovered.</p>
          <div className="mt-5 flex justify-end gap-5">
            <button onClick={() => setPurge(null)}>Cancel</button>
            <button
              className="danger"
              onClick={() => {
                void act(purge, "PURGE");
                setPurge(null);
              }}
            >
              Delete permanently
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
