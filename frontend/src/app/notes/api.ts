import axios from "axios";

export type Collection = "ACTIVE" | "ARCHIVE" | "TRASH";
export type Preview = {
  noteId: string;
  title: string;
  body: string;
  checkedRanges?: [number, number][];
  pinned: boolean;
  tags: string[];
  revision: number | null;
  color?: string;
  updatedAt?: string;
};
export type Note = Preview & { html?: string; collection: Collection };

export function newNote(): Note {
  return {
    noteId: crypto.randomUUID(),
    title: "",
    body: "",
    pinned: false,
    tags: [],
    revision: null,
    collection: "ACTIVE",
  };
}

export type NotesApi = ReturnType<typeof createNotesApi>;

export function createNotesApi(
  account: string,
  lock: (value: boolean) => void,
) {
  const client = axios.create({ headers: { "X-NoteQuick-Account": account } });
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if ([401, 412].includes(error.response?.status)) lock(true);
      return Promise.reject(error);
    },
  );
  async function checkSession() {
    try {
      await client.get("/api/notes/session");
      lock(false);
    } catch {
      // Offline tabs retain drafts. Only an explicit session rejection locks the UI.
    }
  }
  async function loadNotes(
    params: {
      collection: Collection;
      page: number;
      term: string;
      tag: string;
      sort: string;
      includeTags: boolean;
    },
    signal: AbortSignal,
  ) {
    const response = await client.post<{
      data: {
        items: Preview[];
        more: boolean;
        tags: string[] | null;
        suggestions: string[] | null;
      };
    }>("/api/notes/search", params, { signal });
    return response.data.data;
  }

  async function readNote({ noteId }: Preview) {
    return (await client.post<{ data: Note }>("/api/notes/read", { noteId }))
      .data.data;
  }

  async function saveNote(note: Note) {
    const response = await client.put<{ data: Note }>("/api/notes", note);
    return response.data.data;
  }

  function moveNote(
    { noteId, revision }: Preview,
    target: Collection | "PURGE",
  ) {
    return client.post(
      target === "PURGE" ? "/api/notes/purge" : "/api/notes/move",
      { noteId, revision, target },
    );
  }

  return { loadNotes, readNote, saveNote, moveNote, checkSession };
}

export function isConflict(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
