"use client";

import { useEffect, useState } from "react";
import { LuNotebookPen, LuPlus, LuSearch } from "react-icons/lu";
import { MdOutlinePushPin, MdPushPin } from "react-icons/md";
import { toast } from "@/utils/toast";
import { isConflict, loadNotes, newNote, saveNote, type Note } from "./api";
import NoteEditor from "./NoteEditor";

export default function Notes({ autosave }: { autosave: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<Note | null>(null);
  const [pinning, setPinning] = useState<string | null>(null);

  function refresh() {
    setLoading(true);
    setFailed(false);
    void fetchList();
  }

  async function fetchList(signal?: AbortSignal) {
    try {
      const list = await loadNotes(signal);
      if (!signal?.aborted) setNotes(list);
    } catch {
      if (!signal?.aborted) setFailed(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void fetchList(controller.signal);
    return () => controller.abort();
  }, []);

  function update(saved: Note) {
    setNotes((list) => [saved, ...list.filter((n) => n.noteId !== saved.noteId)]);
  }

  async function togglePin(note: Note) {
    setPinning(note.noteId);
    try {
      update(await saveNote({ ...note, pinned: !note.pinned }));
    } catch (error) {
      if (isConflict(error)) refresh();
      toast.error("Pin wasn’t changed", "Check the note and try again.");
    } finally {
      setPinning(null);
    }
  }

  const search = query.trim().toLowerCase();
  const tags = [...new Set(notes.flatMap((note) => note.tags))].sort();
  const activeTag = tags.includes(filter) ? filter : "";
  const visible = notes.filter((note) =>
    (!activeTag || note.tags.includes(activeTag)) &&
    (!search || note.title.toLowerCase().includes(search) || note.body.toLowerCase().includes(search)
      || note.tags.some((tag) => `#${tag}`.includes(search)))
  );
  const pinned = visible.filter((n) => n.pinned);
  const others = visible.filter((n) => !n.pinned);

  function group(label: string, items: Note[]) {
    if (!items.length) return null;
    return (
      <section aria-label={label} className="mt-7">
        <h2 className="mb-3 text-sm font-semibold text-zinc-600 dark:text-zinc-300">{label}</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((note) => {
            const name = note.title.trim() || note.body.trim().slice(0, 60) || "Untitled";
            return (
              <article key={note.noteId} className="relative rounded-xl border border-light-borderPrimary bg-white shadow-sm transition-colors hover:border-violet-400 dark:border-dark-borderSecondary dark:bg-dark-background">
                <button type="button" aria-label={`Open ${name}`} disabled={pinning === note.noteId}
                  onClick={() => setEditor(note)}
                  className="flex min-h-36 h-full w-full flex-col gap-2 rounded-xl p-5 text-left [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-violet-500">
                  <span className="line-clamp-2 w-full pr-8 font-bold">{note.title.trim() || "Untitled"}</span>
                  <span className="line-clamp-5 w-full whitespace-pre-wrap text-sm leading-6 text-zinc-600 dark:text-zinc-300">{note.body}</span>
                  {note.tags.length > 0 && (
                    <span className="mt-auto flex w-full flex-wrap gap-1.5 pt-2">
                      {note.tags.map((tag) => (
                        <span key={tag} className="rounded-md bg-violet-500/10 px-2 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">#{tag}</span>
                      ))}
                    </span>
                  )}
                </button>
                <button type="button" aria-label={`${note.pinned ? "Unpin" : "Pin"} ${name}`}
                  title={note.pinned ? "Unpin note" : "Pin note"} disabled={!!pinning}
                  onClick={() => togglePin(note)}
                  className="absolute right-2 top-2 grid size-11 place-items-center rounded-lg text-zinc-500 hover:bg-violet-500/10 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50 dark:text-zinc-400">
                  {note.pinned ? <MdPushPin size={21} className="text-light-buttonPrimary dark:text-violet-400" /> : <MdOutlinePushPin size={21} />}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-5xl">
      <header className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">NOTES</h1>
        <button type="button" disabled={loading || failed} onClick={() => { setQuery(""); setFilter(""); setEditor(newNote()); }}
          className="flex h-10 items-center gap-2 rounded-lg bg-light-buttonPrimary px-4 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-50 dark:bg-dark-buttonPrimary">
          <LuPlus size={18} /> New Note
        </button>
      </header>
      <label className="mt-5 flex h-11 max-w-lg items-center gap-3 rounded-xl border border-light-borderPrimary bg-white px-4 focus-within:ring-2 focus-within:ring-violet-400 dark:border-dark-borderSecondary dark:bg-dark-background">
        <LuSearch className="text-zinc-500" />
        <input type="search" aria-label="Search notes" placeholder="Search notes" value={query}
          onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm" />
      </label>
      {tags.length > 0 && (
        <div role="group" aria-label="Filter notes by tag" className="mt-4 flex flex-wrap gap-2">
          {["", ...tags].map((tag) => (
            <button key={tag} type="button" aria-pressed={activeTag === tag} onClick={() => setFilter(tag)}
              className="max-w-full rounded-full border border-light-borderPrimary px-3 py-1.5 text-sm font-medium [overflow-wrap:anywhere] aria-pressed:border-transparent aria-pressed:bg-light-buttonActive aria-pressed:text-white focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-dark-borderSecondary dark:aria-pressed:bg-dark-buttonActive">
              {tag ? `#${tag}` : "All tags"}
            </button>
          ))}
        </div>
      )}
      {loading ? <p role="status" className="mt-8">Loading notes…</p> : failed ? (
        <div role="alert" className="mt-8">Couldn’t load your notes. <button className="underline" onClick={() => refresh()}>Try again</button></div>
      ) : visible.length ? (
        <>
          {group("Pinned", pinned)}
          {group(pinned.length ? "Other notes" : "All notes", others)}
        </>
      ) : (
        <div className="mt-7 flex flex-col items-center gap-2 rounded-xl border border-dashed border-light-borderDivider py-14 dark:border-dark-borderDivider">
          <LuNotebookPen size={30} className="mb-1 text-light-buttonPrimary dark:text-violet-400" />
          <h2 className="font-semibold">{search ? "No matching notes" : "No notes yet"}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{search ? "Try a different search." : "Create a note to start writing."}</p>
        </div>
      )}
      {editor && <NoteEditor initial={editor} autosave={autosave} suggestions={tags} onSaved={update} onClose={(reload) => {
        setEditor(null);
        if (reload) refresh();
      }} />}
    </div>
  );
}
