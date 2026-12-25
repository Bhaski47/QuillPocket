"use client";

import { LuLayoutGrid, LuList, LuNotebook, LuPlus, LuTrash2 } from "react-icons/lu";
import { FilterGroup, FilterLabel, SearchField, SortField, TagFilters } from "@/components/FilterControls";
import { Skeleton, TagSkeleton } from "@/components/Skeleton";
import type { Ref } from "react";
import type { Collection } from "./api";
import { options, usePreferences } from "./preferences";

export const collections = {
  ACTIVE: ["Active", LuNotebook],
  TRASH: ["Trash", LuTrash2],
} as const;

export function NotesHeading({ buttonRef, onCreate, disabled, loading }: {
  buttonRef?: Ref<HTMLButtonElement>;
  onCreate?: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      {loading ? (
        <>
          <div className="flex h-8 items-center sm:h-9"><Skeleton className="h-6 w-20" /></div>
          <Skeleton className="h-10 w-[121px] rounded-lg" />
        </>
      ) : (
        <>
          <h1 className="page-title">Notes</h1>
          <button className="primary" type="button" ref={buttonRef} onClick={onCreate} disabled={disabled}>
            <LuPlus />
            New Note
          </button>
        </>
      )}
    </header>
  );
}

export function NotesFilters({
  collection = "ACTIVE", query = "", tag = "", tags = [], loadingTags,
  onCollection, onQuery, onTag, onSort,
}: {
  collection?: Collection;
  query?: string;
  tag?: string;
  tags?: string[];
  loadingTags: boolean;
  onCollection?: (value: Collection) => void;
  onQuery?: (value: string) => void;
  onTag?: (value: string) => void;
  onSort?: () => void;
}) {
  const [prefs, update] = usePreferences();

  const collectionKeys = Object.keys(collections) as (keyof typeof collections)[];
  const selectedCollectionIndex = Math.max(0, collectionKeys.indexOf(collection as keyof typeof collections));

  return (
    <div className="filter-bar">
      <FilterGroup label="Note collections" selected={selectedCollectionIndex}>
        {collectionKeys.map((key) => {
          const [label, Icon] = collections[key];
          return (
            <button key={key} type="button" aria-pressed={collection === key} onClick={() => onCollection?.(key)}>
              <Icon />
              <FilterLabel text={label} />
            </button>
          );
        })}
      </FilterGroup>
      <div className="filter-row">
        <SearchField label="Search notes" maxLength={255} value={query} onChange={onQuery ?? (() => {})} />
        <SortField label="Sort notes" value={prefs.sort} options={options.sort} onChange={(value) => {
          onSort?.();
          update("sort", value);
        }} />
        <FilterGroup compact label="Note view" selected={prefs.view === "grid" ? 0 : 1}>
          {([["grid", LuLayoutGrid], ["list", LuList]] as const).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              title={options.view[key] + " view"}
              aria-label={options.view[key] + " view"}
              aria-pressed={prefs.view === key}
              onClick={() => update("view", key)}
            >
              <Icon />
            </button>
          ))}
        </FilterGroup>
      </div>
      {loadingTags ? <TagSkeleton /> : (
        <TagFilters label="Filter notes by tag" tags={tags} value={tag} onChange={onTag ?? (() => {})} />
      )}
    </div>
  );
}
