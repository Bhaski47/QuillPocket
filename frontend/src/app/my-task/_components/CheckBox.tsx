"use client";
import { useGeneral } from "@/provider/GeneralProvider";
import TaskBox from "./TaskBox";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LuListChecks, LuTag } from "react-icons/lu";
import { type CSSProperties, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { allTodos, taskBoxProps, userDetails } from "@/types";
import TodoList from "./TodoList";
import { getAllTags } from "@/actions/getAllTags";
import { useUserStore } from "@/store/useUserStore";
import { useTodoStore } from "@/store/useTodoStore";
import { TodoStatus } from "@/enum/TodoStatus";
import { MOTION_DURATION, MOTION_EASE } from "@/constants/motion";

const TASK_PANEL_MS = 350;
const REDUCED_TASK_PANEL_MS = 120;
const EXIT_FALLBACK_MARGIN_MS = 100;
const taskPanelTiming = {
  "--task-panel-duration": `${TASK_PANEL_MS}ms`,
  "--task-panel-reduced-duration": `${REDUCED_TASK_PANEL_MS}ms`,
} as CSSProperties;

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
  const [isMobile, setIsMobile] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const dirtyRef = useRef(false);
  const hadOpenPopoverRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const openRafRef = useRef<number | null>(null);
  const openRaf2Ref = useRef<number | null>(null);
  const isClosingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    panelHeight: number;
    active: boolean;
  } | null>(null);
  const reduced = useReducedMotion();
  const ease = MOTION_EASE.exit;

  useLayoutEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      setIsMobile(mobileMq.matches);
    };
    sync();
    mobileMq.addEventListener("change", sync);
    return () => {
      mobileMq.removeEventListener("change", sync);
    };
  }, []);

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
  const mode: "new" | "edit" = taskData.mode === "new" ? "new" : "edit";
  const editorKey = taskData.todoId ?? taskData.mode ?? "closed";

  // Always open Add Task and Edit Task in the adaptive viewport-fixed modal
  // (bottom sheet on mobile, centered floating dialog on tablet/laptop/desktop/large screens).
  const useModal = isEditorOpen;
  const useSidePanel = false;

  const [closingTask, setClosingTask] = useState<taskBoxProps>({});
  const closingTaskRef = useRef<taskBoxProps>({});
  const activeModalData = useModal ? taskData : closingTask;

  // Mount the expensive date controls in the closed native dialog when idle.
  // Consume the prepared form once. Closing unmounts it and drops all draft state.
  const [prepared, setPrepared] = useState(false);
  if (useModal && prepared) setPrepared(false);
  useEffect(() => {
    if (useModal) return;
    const prepare = () => startTransition(() => setPrepared(true));
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(prepare);
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(prepare, 150);
    return () => window.clearTimeout(id);
  }, [useModal]);

  const prevOpenRef = useRef(false);
  const requestCloseRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (useModal) {
      closingTaskRef.current = taskData;
    }
    if (useModal && !prevOpenRef.current) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body) {
        openerRef.current = active;
      }
      dirtyRef.current = false;
    }
    prevOpenRef.current = useModal;
  }, [useModal, taskData]);

  const cancelPendingFrames = useCallback(() => {
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
    if (openRaf2Ref.current !== null) {
      cancelAnimationFrame(openRaf2Ref.current);
      openRaf2Ref.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const restoreFocus = useCallback(() => {
    const target = openerRef.current;
    openerRef.current = null;
    if (!target) return;
    requestAnimationFrame(() => {
      if (target.isConnected && Object.keys(useTodoStore.getState().currentTodo).length === 0) {
        target.focus({ preventScroll: true });
      }
    });
  }, []);

  const finalizeClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!isClosingRef.current) return;
    cancelPendingFrames();
    isClosingRef.current = false;
    if (dialog) {
      if (dialog.open) dialog.close();
      dialog.setAttribute("data-phase", "closed");
      dialog.removeAttribute("data-swiping");
      dialog.style.removeProperty("--sheet-backdrop-opacity");
    }
    if (panelRef.current) panelRef.current.style.transform = "";
    if (backdropRef.current) backdropRef.current.style.opacity = "";
    dirtyRef.current = false;
    setTaskData({});
    setClosingTask({});
    restoreFocus();
  }, [cancelPendingFrames, restoreFocus, setTaskData]);

  const performClose = useCallback(() => {
    if (isClosingRef.current) return;
    const dialog = dialogRef.current;
    setConfirmDiscard(false);
    cancelPendingFrames();

    if (!dialog || !dialog.open) {
      dirtyRef.current = false;
      setTaskData({});
      setClosingTask({});
      restoreFocus();
      return;
    }

    // Freeze the task snapshot and trigger the compositor exit transition.
    // Note: data-phase is NOT controlled by React JSX so re-renders never
    // overwrite "closing" back to "closed" before the exit transition completes.
    setClosingTask(closingTaskRef.current);
    isClosingRef.current = true;
    dialog.removeAttribute("data-swiping");
    if (panelRef.current) panelRef.current.style.transform = "";
    if (backdropRef.current) backdropRef.current.style.opacity = "";
    dialog.removeAttribute("data-motion-settled");
    dialog.setAttribute("data-phase", "closing");

    const waitMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? REDUCED_TASK_PANEL_MS
      : TASK_PANEL_MS;

    // Fallback safety timer in case transitionend doesn't fire (e.g. background tab).
    closeTimerRef.current = window.setTimeout(finalizeClose, waitMs + EXIT_FALLBACK_MARGIN_MS);
  }, [cancelPendingFrames, finalizeClose, restoreFocus, setTaskData]);

  const requestClose = useCallback(() => {
    if (saving || isClosingRef.current) return;
    if (confirmDiscard) {
      setConfirmDiscard(false);
      return;
    }
    if (dirtyRef.current) {
      setConfirmDiscard(true);
      return;
    }
    performClose();
  }, [confirmDiscard, performClose, saving]);

  // Measure side-panel alignment offset on ultra-wide desktops.
  useLayoutEffect(() => {
    if (!useSidePanel) return;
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
  }, [allTodos, useSidePanel]);

  useEffect(() => {
    requestCloseRef.current = requestClose;
  }, [requestClose]);

  // Explicit modal phase lifecycle: closed -> opening (100% off-screen) -> open (0%).
  // Guarantees zero upward/downward jump on frame 1 because the sheet is painted
  // strictly at translate3d(0, 100%, 0) before the transition begins.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!useModal) {
      cancelPendingFrames();
      isClosingRef.current = false;
      if (dialog.open) {
        dialog.removeAttribute("data-swiping");
        dialog.setAttribute("data-phase", "closed");
        dialog.close();
      }
      return;
    }

    // Interrupt any mid-exit close cleanly without jumping back to closed.
    const wasClosing = isClosingRef.current;
    cancelPendingFrames();
    isClosingRef.current = false;
    dialog.removeAttribute("data-swiping");
    dialog.style.removeProperty("--sheet-backdrop-opacity");
    if (panelRef.current) panelRef.current.style.transform = "";

    const viewport = window.visualViewport;
    const isMobileSheet = window.matchMedia("(max-width: 639px)").matches;
    let frame = 0;
    const clearViewportVars = () => {
      dialog.style.removeProperty("--task-sheet-vh");
      dialog.style.removeProperty("--task-sheet-top");
      dialog.style.removeProperty("--task-sheet-safe-bottom");
    };
    const fit = () => {
      // On desktop (>= 640px), keep modal positioning strictly CSS viewport-fixed
      // so page scroll / Windows display scaling never shifts the dialog.
      if (!window.matchMedia("(max-width: 639px)").matches) {
        clearViewportVars();
        return;
      }
      // Keyboard dismissal can resize and pan Safari mid-exit. Keep the
      // slide anchored to its starting bounds until the dialog closes.
      if (isClosingRef.current || !viewport || viewport.scale !== 1) return;
      const height = Math.round(viewport.height);
      dialog.style.setProperty("--task-sheet-vh", `${height}px`);
      dialog.style.setProperty("--task-sheet-top", `${Math.round(viewport.offsetTop)}px`);
      if (height < window.innerHeight - 1) {
        dialog.style.setProperty("--task-sheet-safe-bottom", "0px");
      } else {
        dialog.style.removeProperty("--task-sheet-safe-bottom");
      }
    };
    const scheduleFit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    fit();

    if (!dialog.open) {
      dialog.removeAttribute("data-motion-settled");
      dialog.setAttribute("data-phase", "opening");
      dialog.showModal();
      // Give the browser a frame at the starting transform before retargeting.
      openRafRef.current = requestAnimationFrame(() => {
        openRafRef.current = null;
        openRaf2Ref.current = requestAnimationFrame(() => {
          openRaf2Ref.current = null;
          if (!isClosingRef.current && dialog.open) {
            dialog.setAttribute("data-phase", "open");
          }
        });
      });
    } else if (wasClosing) {
      // Mid-close interruption: retarget smoothly straight back to open from current transform.
      dialog.setAttribute("data-phase", "open");
    }

    if (isMobileSheet) {
      viewport?.addEventListener("resize", scheduleFit);
      viewport?.addEventListener("scroll", scheduleFit);
    }
    window.addEventListener("resize", scheduleFit);

    const pushedPath = location.pathname;
    const pushMarker = () => {
      history.pushState({ ...history.state, taskDialog: true }, "", location.href);
    };
    if (!history.state?.taskDialog) pushMarker();

    const onPopState = () => {
      pushMarker();
      requestCloseRef.current();
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
      window.removeEventListener("resize", scheduleFit);
      window.removeEventListener("popstate", onPopState);
      if (!dialog.open && location.pathname === pushedPath && history.state?.taskDialog) {
        history.replaceState({ ...history.state, taskDialog: undefined }, "", location.href);
      }
    };
  }, [useModal, cancelPendingFrames]);

  useEffect(() => {
    if (!useModal || mode === "new") return;
    const frame = requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [useModal, mode, editorKey]);

  useEffect(() => {
    if (!useSidePanel) return;
    const frame = requestAnimationFrame(() => {
      editorRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [useSidePanel, editorKey]);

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

  // Mobile bottom-sheet swipe-down handlers (direct DOM transform, zero re-renders during drag).
  const onSheetPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!isMobile || saving || isClosingRef.current) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select, [role='button']")) {
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      panelHeight: panel.offsetHeight || 400,
      active: false,
    };
  };

  const onSheetPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    const drag = dragRef.current;
    const panel = panelRef.current;
    const dialog = dialogRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !panel || !dialog) return;

    const dy = e.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dy) < 6) return;
      drag.active = true;
      dialog.setAttribute("data-swiping", "true");
    }

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityY = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const translate = dy >= 0 ? dy : dy * 0.18;
    panel.style.transform = `translate3d(0, ${translate}px, 0)`;
    if (backdropRef.current) {
      const progress = Math.max(0, Math.min(1, 1 - Math.max(0, dy) / drag.panelHeight));
      backdropRef.current.style.opacity = String(progress);
    }
  };

  const endSheetDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const panel = panelRef.current;
    const dialog = dialogRef.current;
    dragRef.current = null;
    if (!drag || drag.pointerId !== e.pointerId || !panel || !dialog) return;
    if (!drag.active) return;

    const dy = e.clientY - drag.startY;
    const shouldDismiss = e.type !== "pointercancel" &&
      (dy > Math.min(140, drag.panelHeight * 0.3) || drag.velocityY > 0.5);

    dialog.removeAttribute("data-swiping");
    if (backdropRef.current) backdropRef.current.style.opacity = "";
    panel.style.transform = "";

    if (shouldDismiss) {
      requestClose();
    }
  };

  const displayedTodos = useMemo(() => {
    if (!allTodos || !Array.isArray(allTodos)) return [];

    const query = searchQuery.trim().toLowerCase();
    let list = allTodos.filter((item) => !query ||
      item.title?.toLowerCase().includes(query) || item.description?.toLowerCase().includes(query));

    if (statusFilter === "ACTIVE") {
      list = list.filter((item) => item?.status !== TodoStatus.COMPLETED);
    } else if (statusFilter === "COMPLETED") {
      list = list.filter((item) => item?.status === TodoStatus.COMPLETED);
    }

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
      setCurrentTodo({ mode: currentTodo.mode ?? "edit", ...newValue });
    } else {
      if (value.title !== undefined) {
        setCurrentTodo({ mode: currentTodo.mode ?? "edit", ...value });
      } else setCurrentTodo(value);
    }
  };

  const activeModalMode: "new" | "edit" = activeModalData.mode === "new" ? "new" : "edit";


  // Editor keystrokes and dialog phases must not remeasure the list's layout animations.
  const taskList = useMemo(() => (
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
  ), [displayedTodos, ease, reduced, searchQuery, selectedTag, setSelectedTag, setTaskData, statusFilter]);

  return (
    <>
      {taskList}

      {/* Adaptive floating modal: static top-layer dialog containing separate
          backdrop, positioning wrapper, and independently animated sheet. */}
      <dialog
        ref={dialogRef}
        style={taskPanelTiming}
        aria-label={activeModalMode === "new" ? "Add new task" : "Task editor"}
        className="task-sheet-dialog"
        onKeyDownCapture={(e) => {
          if (
            e.key === "Escape" &&
            dialogRef.current?.querySelector(
              '[role="listbox"], .task-calendar-popover, [role="dialog"]',
            )
          ) {
            hadOpenPopoverRef.current = true;
            setTimeout(() => {
              hadOpenPopoverRef.current = false;
            }, 0);
          }
        }}
        onCancel={(e) => {
          e.preventDefault();
          if (saving || hadOpenPopoverRef.current) {
            hadOpenPopoverRef.current = false;
            return;
          }
          requestClose();
        }}
        onClose={(event) => {
          // A native close event may arrive after this dialog has reopened.
          if (event.currentTarget.open) return;
          if (Object.keys(useTodoStore.getState().currentTodo).length > 0 && !isClosingRef.current) {
            dirtyRef.current = false;
            setTaskData({});
            setClosingTask({});
            restoreFocus();
          }
        }}
      >
        <div
          ref={backdropRef}
          className="task-sheet-backdrop"
          aria-hidden="true"
          onClick={requestClose}
        />
        <div className="task-sheet-positioner">
          {(prepared || Object.keys(activeModalData).length > 0) && (
            <section
              ref={panelRef}
              aria-label="Task editor"
              tabIndex={-1}
              onTransitionEnd={(e) => {
                if (e.target !== panelRef.current) return;
                const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                if (e.propertyName !== (reduced ? "opacity" : "transform")) return;
                if (isClosingRef.current) {
                  finalizeClose();
                } else if (dialogRef.current?.getAttribute("data-phase") === "open") {
                  dialogRef.current.setAttribute("data-motion-settled", "");
                }
              }}
              className="task-sheet-panel flex min-h-0 flex-col overflow-hidden rounded-t-2xl border-t border-[var(--ui-line)] bg-[var(--ui-surface)] text-light-textPrimary outline-none dark:text-dark-textPrimary"
            >
              <TaskBox
                preparing={prepared}
                taskData={activeModalData}
                setTaskData={wrappedSetTaskData}
                mode={activeModalMode}
                isLoading={saving}
                setIsLoading={setSaving}
                onRequestClose={requestClose}
                onCloseImmediate={performClose}
                onDirtyChange={(dirty) => {
                  dirtyRef.current = dirty;
                  if (!dirty) setConfirmDiscard(false);
                }}
                confirmDiscard={confirmDiscard}
                onCancelDiscard={() => setConfirmDiscard(false)}
                onConfirmDiscard={performClose}
                showDragHandle={isMobile}
                onDragHandlePointerDown={onSheetPointerDown}
                onDragHandlePointerMove={onSheetPointerMove}
                onDragHandlePointerUp={endSheetDrag}
                onDragHandlePointerCancel={endSheetDrag}
                autoFocusTitle={activeModalMode === "new"}
              />
            </section>
          )}
        </div>
      </dialog>

      {/* Ultra-wide desktop right-side panel for editing existing tasks */}
      <AnimatePresence mode="wait">
        {useSidePanel && (
          <motion.section
            key={editorKey}
            ref={editorRef}
            aria-label="Task editor"
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { opacity: 0, transform: "translateY(10px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.12 } }
                : { opacity: 0, transform: "translateY(8px)", transition: { duration: MOTION_DURATION.taskOut, ease: MOTION_EASE.exit } }
            }
            transition={{ duration: reduced ? 0.12 : MOTION_DURATION.taskIn, ease: MOTION_EASE.enter }}
            style={{ "--editor-offset-top": `${editorOffset}px` } as React.CSSProperties}
            className="mt-6 flex min-h-0 w-full scroll-mt-[calc(var(--nav-height)+1rem)] flex-col overflow-hidden rounded-2xl border border-[var(--ui-line)] bg-[var(--ui-surface)] text-light-textPrimary shadow-sm outline-none dark:text-dark-textPrimary min-[1800px]:col-start-2 min-[1800px]:row-span-2 min-[1800px]:row-start-1 min-[1800px]:mt-[var(--editor-offset-top,0px)]"
          >
            <TaskBox
              key={editorKey}
              taskData={taskData}
              setTaskData={wrappedSetTaskData}
              mode="edit"
              isLoading={saving}
              setIsLoading={setSaving}
              onDirtyChange={(dirty) => {
                dirtyRef.current = dirty;
                if (!dirty) setConfirmDiscard(false);
              }}
              confirmDiscard={confirmDiscard}
              onCancelDiscard={() => setConfirmDiscard(false)}
              onConfirmDiscard={() => {
                setConfirmDiscard(false);
                dirtyRef.current = false;
                setTaskData({});
              }}
              onRequestClose={() => {
                if (saving) return;
                if (dirtyRef.current && !confirmDiscard) {
                  setConfirmDiscard(true);
                  return;
                }
                setConfirmDiscard(false);
                dirtyRef.current = false;
                setTaskData({});
              }}
              onCloseImmediate={() => {
                setConfirmDiscard(false);
                dirtyRef.current = false;
                setTaskData({});
              }}
            />
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
