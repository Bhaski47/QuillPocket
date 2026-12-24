"use client";
import { useGeneral } from "@/provider/GeneralProvider";
import TaskBox from "./TaskBox";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LuListChecks, LuTag } from "react-icons/lu";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { allTodos, taskBoxProps, userDetails } from "@/types";
import TodoList from "./TodoList";
import { getAllTags } from "@/actions/getAllTags";
import { useUserStore } from "@/store/useUserStore";
import { useTodoStore } from "@/store/useTodoStore";
import { TodoStatus } from "@/enum/TodoStatus";

export default function CheckBox({
  userDetails,
  initialTodos,
}: {
  userDetails: userDetails;
  initialTodos: allTodos;
}) {
  const { prefs } = useGeneral();
  const [saving, setSaving] = useState(false);
  const [editorOffset, setEditorOffset] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const ease = [0.23, 1, 0.32, 1] as const;
  useLayoutEffect(() => {
    useTodoStore.setState({ statusFilter: prefs.taskFilter, sortOrder: prefs.taskSort });
  }, [prefs.taskFilter, prefs.taskSort]);

  const taskData: taskBoxProps = useTodoStore((s) => s.currentTodo);
  const setTaskData = useTodoStore((s) => s.setCurrentTodo);
  const allTodos = useTodoStore((s) => s.allTodos);
  const setAllTodos = useTodoStore((s) => s.setAllTodos);
  const statusFilter = useTodoStore((s) => s.statusFilter);
  const sortOrder = useTodoStore((s) => s.sortOrder);
  const setTags = useTodoStore((s) => s.setTags);
  const searchQuery = useTodoStore((s) => s.searchQuery);
  const selectedTag = useTodoStore((s) => s.selectedTag);
  const setSelectedTag = useTodoStore((s) => s.setSelectedTag);
  const setEmail = useUserStore((s) => s.setEmail);
  const setUserName = useUserStore((s) => s.setUserName);
  const isEditorOpen = Object.keys(taskData).length > 0;
  const editorKey = taskData.todoId ?? taskData.mode ?? "closed";

  useLayoutEffect(() => {
    if (!isEditorOpen) return;
    const grid = listRef.current?.closest("[data-my-tasks-grid]") as HTMLElement | null;
    if (!grid) return;

    const measure = () => {
      const anchor =
        (grid.querySelector("[data-task-editor-anchor]") as HTMLElement | null) ??
        (grid.querySelector("[data-task-filter-bar]") as HTMLElement | null);
      if (!anchor) {
        setEditorOffset(0);
        return;
      }
      const gridRect = grid.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      setEditorOffset(Math.max(0, Math.round(anchorRect.top - gridRect.top)));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    const anchor = grid.querySelector("[data-task-editor-anchor]");
    const filterBar = grid.querySelector("[data-task-filter-bar]");
    if (anchor) observer.observe(anchor);
    if (filterBar) observer.observe(filterBar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [allTodos, isEditorOpen]);

  useEffect(() => {
    if (!isEditorOpen) return;
    const frame = requestAnimationFrame(() => {
      const el = editorRef.current;
      if (!el) return;
      if (!window.matchMedia("(min-width: 1800px)").matches) {
        el.scrollIntoView({ behavior: "instant", block: "start" });
      }
      el.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [isEditorOpen, editorKey]);

  useEffect(() => {
    if ("email" in userDetails && "username" in userDetails) {
      setEmail(userDetails.email);
      setUserName(userDetails.username);
    }
  }, [setEmail, setUserName, userDetails]);

  useEffect(() => {
    setAllTodos(initialTodos);
  }, [initialTodos, setAllTodos]);

  useEffect(() => {
    let active = true;
    getAllTags().then((res) => {
      if (active && Array.isArray(res)) setTags(res);
    });
    return () => { active = false; };
  }, [setTags, initialTodos]);

  // Compute filtered and sorted tasks
  const displayedTodos = useMemo(() => {
    if (!allTodos || !Array.isArray(allTodos)) return [];

    const query = searchQuery.trim().toLowerCase();
    let list = allTodos.filter((item) => !query ||
      item.title?.toLowerCase().includes(query) || item.description?.toLowerCase().includes(query));

    // 1. General Filter: When "COMPLETED", show only completed. When "ACTIVE", show only pending.
    if (statusFilter === "ACTIVE") {
      list = list.filter((item) => item?.status !== TodoStatus.COMPLETED);
    } else if (statusFilter === "COMPLETED") {
      list = list.filter((item) => item?.status === TodoStatus.COMPLETED);
    }

    // 2. Tag Filter: If selectedTag is active, filter todos that include this tag
    if (selectedTag) {
      const normalizedSelected = selectedTag.trim().toLowerCase();
      list = list.filter((item) => {
        if (!Array.isArray(item?.tags)) return false;
        return item.tags.some(
          (t) =>
            typeof t === "string" && t.trim().toLowerCase() === normalizedSelected
        );
      });
    }

    // 3. Sort Order: Default is DESC (newest first)
    list.sort((a, b) => {
      const parseDate = (val?: unknown) => {
        if (!val) return 0;
        if (typeof val === "string") return new Date(val).getTime();
        if (typeof val === "object" && val !== null && "year" in val) {
          const d = val as {
            year: number;
            month?: number;
            day?: number;
            hour?: number;
            minute?: number;
          };
          return new Date(
            d.year,
            (d.month || 1) - 1,
            d.day || 1,
            d.hour || 0,
            d.minute || 0
          ).getTime();
        }
        return 0;
      };

      const timeA = parseDate(a.fromDate) || parseDate(a.toDate);
      const timeB = parseDate(b.fromDate) || parseDate(b.toDate);

      if (timeA && timeB && timeA !== timeB) {
        return sortOrder === "DESC" ? timeB - timeA : timeA - timeB;
      }

      // Fallback sort by todoId
      const idA = String(a.todoId || "");
      const idB = String(b.todoId || "");
      return sortOrder === "DESC"
        ? idB.localeCompare(idA, undefined, { numeric: true })
        : idA.localeCompare(idB, undefined, { numeric: true });
    });

    return list;
  }, [allTodos, statusFilter, selectedTag, sortOrder, searchQuery]);

  const wrappedSetTaskData: React.Dispatch<
    React.SetStateAction<taskBoxProps>
  > = (value) => {
    const { currentTodo, setCurrentTodo } = useTodoStore.getState();
    const currentKey = currentTodo.todoId ?? currentTodo.mode ?? "closed";
    if (currentKey !== editorKey) return;

    if (typeof value === "function") {
      const newValue = (value as (prev: taskBoxProps) => taskBoxProps)(
        currentTodo,
      );
      setCurrentTodo({ mode: "edit", ...newValue });
    } else {
      if (value.title !== undefined) {
        setCurrentTodo({ mode: "edit", ...value });
      } else setCurrentTodo(value);
    }
  };

  return (
    <>
      <div
        ref={listRef}
        className="ui-panel relative mt-4 w-full max-w-5xl min-w-0 divide-y divide-[var(--ui-line)] overflow-hidden min-[1800px]:col-start-1 min-[1800px]:row-start-2"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {displayedTodos.length > 0 ? (
            displayedTodos.map((item: taskBoxProps, index: number) => {
              return (
                <motion.div
                  key={item.todoId ?? index}
                  layout={reduced ? false : "position"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, pointerEvents: "none" }}
                  transition={{ duration: 0.14, ease, layout: { duration: 0.2, ease } }}
                >
                  <TodoList taskData={item} setTaskData={setTaskData} />
                </motion.div>
              );
            })
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className="empty-state">
              {selectedTag ? <LuTag size={24} /> : <LuListChecks size={24} />}
              <h2>
                {searchQuery
                  ? "No matching tasks"
                  : selectedTag
                  ? `No tasks with tag #${selectedTag}`
                  : statusFilter === "COMPLETED"
                  ? "No completed tasks"
                  : statusFilter === "ACTIVE"
                  ? "No pending tasks"
                  : "No tasks yet"}
              </h2>
              <p>
                {searchQuery
                  ? "Try another search or clear your filters."
                  : selectedTag
                  ? "No tasks match the active tag filter."
                  : statusFilter === "COMPLETED"
                  ? "Tasks marked as completed will appear here."
                  : statusFilter === "ACTIVE"
                  ? "You are all caught up! Add a new task above."
                  : "Choose Add New Task to get started."}
              </p>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="mt-2 px-3 py-1 text-sm font-semibold rounded-lg bg-light-buttonPrimary dark:bg-dark-buttonPrimary text-white hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Clear Tag Filter
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {isEditorOpen && (
        <section
          ref={editorRef}
          aria-label="Task editor"
          tabIndex={-1}
          style={{ "--editor-offset-top": `${editorOffset}px` } as React.CSSProperties}
          className="mt-6 flex min-h-0 w-full scroll-mt-[calc(var(--nav-height)+1rem)] flex-col rounded-2xl border border-[var(--ui-line)] bg-[var(--ui-surface)] text-light-textPrimary shadow-sm outline-none dark:text-dark-textPrimary min-[1800px]:col-start-2 min-[1800px]:row-span-2 min-[1800px]:row-start-1 min-[1800px]:mt-[var(--editor-offset-top,0px)]"
        >
          <TaskBox
            key={editorKey}
            taskData={taskData}
            setTaskData={wrappedSetTaskData}
            mode={taskData.mode ?? "edit"}
            isLoading={saving}
            setIsLoading={setSaving}
          />
        </section>
      )}
    </>
  );
}
