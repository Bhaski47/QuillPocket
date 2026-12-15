import axios from "axios";

export type Note = {
  noteId: string;
  title: string;
  body: string;
  pinned: boolean;
  tags: string[];
  revision: number | null;
};

export function newNote(): Note {
  return { noteId: crypto.randomUUID(), title: "", body: "", pinned: false, tags: [], revision: null };
}

export async function loadNotes(signal?: AbortSignal) {
  const response = await axios.get<{ data: Note[] }>("/api/notes", { signal });
  return response.data.data;
}

export async function saveNote(note: Note) {
  const response = await axios.put<{ data: Note }>("/api/notes", note);
  return response.data.data;
}

export function removeNote({ noteId, revision }: Note) {
  return axios.post("/api/notes/delete", { noteId, revision });
}

export function isConflict(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
