"use client";

import React, { useMemo } from "react";
import { useTodoStore, StatusFilter } from "@/store/useTodoStore";
import { TodoStatus } from "@/enum/TodoStatus";
import { FilterGroup, FilterLabel, SearchField, SortField, TagFilters } from "@/components/FilterControls";

export default function TaskFilter() {
  const statusFilter = useTodoStore((s) => s.statusFilter);
  const setStatusFilter = useTodoStore((s) => s.setStatusFilter);
  const query = useTodoStore((s) => s.searchQuery);
  const setQuery = useTodoStore((s) => s.setSearchQuery);
  const sortOrder = useTodoStore((s) => s.sortOrder);
  const setSortOrder = useTodoStore((s) => s.setSortOrder);
  const allTodos = useTodoStore((s) => s.allTodos);
  const storeTags = useTodoStore((s) => s.tags);
  const selectedTag = useTodoStore((s) => s.selectedTag);
  const setSelectedTag = useTodoStore((s) => s.setSelectedTag);

  // Compute live counts
  const totalCount = allTodos?.length || 0;
  const completedCount =
    allTodos?.filter((item) => item?.status === TodoStatus.COMPLETED).length ||
    0;
  const activeCount = totalCount - completedCount;

  // Aggregate tag counts from all non-removed todos in store
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (Array.isArray(allTodos)) {
      allTodos.forEach((todo) => {
        if (Array.isArray(todo.tags)) {
          const uniqueTags = new Set(
            todo.tags
              .map((t) => (typeof t === "string" ? t.trim().toLowerCase() : ""))
              .filter(Boolean),
          );
          uniqueTags.forEach((t) => {
            counts.set(t, (counts.get(t) || 0) + 1);
          });
        }
      });
    }
    return counts;
  }, [allTodos]);

  const availableTags = useMemo(() => {
    const tagsSet = new Set<string>();
    tagCounts.forEach((_, tag) => tagsSet.add(tag));
    if (Array.isArray(storeTags)) {
      storeTags.forEach((st) => {
        if (st?.name) tagsSet.add(st.name.trim().toLowerCase());
      });
    }
    return Array.from(tagsSet).sort();
  }, [tagCounts, storeTags]);

  const filterOptions: {
    label: string;
    value: StatusFilter;
    count: number;
  }[] = [
    { label: "All Tasks", value: "ALL", count: totalCount },
    {
      label: "Pending",
      value: "ACTIVE",
      count: activeCount,
    },
    {
      label: "Completed",
      value: "COMPLETED",
      count: completedCount,
    },
  ];

  return (
    <div className="filter-bar" data-task-filter-bar>
      <div className="flex min-w-0 flex-col gap-2 sm:gap-3 lg:flex-row lg:items-center">
        <FilterGroup label="Task status" selected={filterOptions.findIndex(option => option.value === statusFilter)}>
          {filterOptions.map(({ label, value, count }) => (
            <button key={value} type="button" aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}>
              <FilterLabel text={label} /><span className="filter-count rounded-full bg-zinc-500/10 px-1.5 text-xs">{count}</span>
            </button>
          ))}
        </FilterGroup>
        <div className="filter-row min-w-0 lg:max-w-md lg:flex-1 lg:justify-end">
          <SearchField label="Search tasks" placeholder="Search tasks..."
            value={query} onChange={setQuery} />
          <SortField label="Sort tasks" value={sortOrder}
            options={{ DESC: "Newest first", ASC: "Oldest first" }}
            onChange={key => setSortOrder(key === "ASC" ? "ASC" : "DESC")} />
        </div>
      </div>
      {availableTags.length > 0 && (
        <div
          data-task-editor-anchor
          className="[&_.tag-filters_button[aria-pressed='true']]:bg-zinc-900/10 [&_.tag-filters_button[aria-pressed='true']]:text-zinc-900 [&_.tag-filters_button[aria-pressed='true']]:shadow-[inset_0_0_0_1px_rgba(24,24,27,0.18)] dark:[&_.tag-filters_button[aria-pressed='true']]:bg-zinc-100/15 dark:[&_.tag-filters_button[aria-pressed='true']]:text-zinc-100 dark:[&_.tag-filters_button[aria-pressed='true']]:shadow-[inset_0_0_0_1px_rgba(244,244,245,0.22)]"
        >
          <TagFilters label="Filter tasks by tag" tags={availableTags} counts={tagCounts}
            value={selectedTag ?? ""} onChange={tag => setSelectedTag(tag || null)} />
        </div>
      )}
    </div>
  );
}
