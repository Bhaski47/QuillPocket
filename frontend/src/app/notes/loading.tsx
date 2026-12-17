"use client";

import { NotesFilters, NotesHeading } from "./NotesControls";
import { NoteCardSkeletons } from "./NotesLoading";
import { usePreferences } from "./preferences";
import "./notes.css";

export default function Loading() {
  const [prefs] = usePreferences();
  return (
    <main className="app-workspace page-gutter py-8 sm:ml-[15%]">
      <div className={"notes-app " + prefs.density}>
        <div inert>
          <NotesHeading loading />
          <NotesFilters loadingTags />
        </div>
        <NoteCardSkeletons view={prefs.view} />
      </div>
    </main>
  );
}
