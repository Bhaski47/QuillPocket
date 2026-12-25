"use client";
import { useGeneral } from "@/provider/GeneralProvider";
import { I18nProvider } from "@react-aria/i18n";
import { getAllTodos } from "@/actions/getAllTodos";
import { normalizeTag } from "@/utils/tags";
import { useTodoStore } from "@/store/useTodoStore";
import { taskBoxProps } from "@/types";
import {
  DatePicker,
  Input,
  Textarea,
  Button,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Autocomplete,
  AutocompleteItem,
  Checkbox,
  Chip,
} from "@heroui/react";
import {
  CalendarDateTime,
  today,
  now,
  ZonedDateTime,
} from "@internationalized/date";
import axios from "axios";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getLocalTimeZone } from "@internationalized/date";
import { toCalendarDateTimeValue, toNoonISO } from "@/utils/FormatTime";
import { LuNotebookPen, LuTrash2, LuX } from "react-icons/lu";
import { useRouter } from "next/navigation";
import NProgress from "nprogress";
import { toast } from "@/utils/toast";

const taskCalendarPopover = {
  placement: "bottom-start",
  offset: 6,
  containerPadding: 8,
  shouldFlip: true,
  disableAnimation: true,
  className: "overlay-dialog",
  classNames: { content: overlayContent + " task-calendar-popover" },
} as const;

export default function TaskBox({
  taskData,
  setTaskData,
  mode,
  isLoading,
  setIsLoading,
  onRequestClose,
  onCloseImmediate,
  onDirtyChange,
  confirmDiscard = false,
  onCancelDiscard,
  onConfirmDiscard,
  showDragHandle = false,
  onDragHandlePointerDown,
  onDragHandlePointerMove,
  onDragHandlePointerUp,
  onDragHandlePointerCancel,
  autoFocusTitle = false,
  preparing = false,
}: {
  taskData: taskBoxProps;
  setTaskData: React.Dispatch<React.SetStateAction<taskBoxProps>>;
  mode: "new" | "edit";
  isLoading: boolean;
  setIsLoading: (saving: boolean) => void;
  onRequestClose?: () => void;
  onCloseImmediate?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  confirmDiscard?: boolean;
  onCancelDiscard?: () => void;
  onConfirmDiscard?: () => void;
  showDragHandle?: boolean;
  onDragHandlePointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onDragHandlePointerMove?: React.PointerEventHandler<HTMLDivElement>;
  onDragHandlePointerUp?: React.PointerEventHandler<HTMLDivElement>;
  onDragHandlePointerCancel?: React.PointerEventHandler<HTMLDivElement>;
  autoFocusTitle?: boolean;
  preparing?: boolean;
}) {
  const { prefs } = useGeneral();
  const router = useRouter();
  // Capture the actual task at activation, never the idle form's placeholder values.
  const [snapshot, setSnapshot] = useState(preparing ? null : taskData);
  if (!preparing && !snapshot) setSnapshot(taskData);
  const initialTodo = snapshot ?? taskData;
  const setTodoListData = useTodoStore((s) => s.setAllTodos);
  const allTodos = useTodoStore((s) => s.allTodos);
  const storeTags = useTodoStore((s) => s.tags);
  const todayDate = today(getLocalTimeZone());
  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isMoveOpen,
    onOpen: onMoveOpen,
    onClose: onMoveClose,
  } = useDisclosure();

  const boxRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const moveNoteIdRef = useRef<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [includeScheduleChoice, setIncludeScheduleChoice] = useState(true);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | undefined>(
    undefined,
  );
  const [tagInput, setTagInput] = useState("");

  useLayoutEffect(() => {
    setPortalContainer(boxRef.current?.closest("dialog") ?? undefined);
  }, []);

  useEffect(() => {
    if (!autoFocusTitle) return;
    const frame = requestAnimationFrame(() => {
      titleInputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [autoFocusTitle]);

  const allExistingTags = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(storeTags)) {
      storeTags.forEach((t) => {
        if (t?.name) set.add(t.name.trim().toLowerCase());
      });
    }
    if (Array.isArray(allTodos)) {
      allTodos.forEach((item: taskBoxProps) => {
        if (Array.isArray(item?.tags)) {
          item.tags.forEach((tag: string) => {
            if (tag && typeof tag === "string" && tag.trim().length > 0) {
              set.add(tag.trim().toLowerCase());
            }
          });
        }
      });
    }
    return Array.from(set).sort();
  }, [allTodos, storeTags]);

  const currentTags = useMemo(() => {
    const raw = taskData.tags;
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    raw.forEach((t) => {
      if (typeof t === "string") {
        const norm = t.trim().toLowerCase();
        if (norm && !seen.has(norm)) {
          seen.add(norm);
          list.push(norm);
        }
      }
    });
    return list;
  }, [taskData.tags]);

  const matchingSuggestions = useMemo(() => {
    const q = tagInput.trim().toLowerCase();
    const available = allExistingTags.filter((tag) => !currentTags.includes(tag));
    if (!q) return available;
    return available.filter((tag) => tag.includes(q));
  }, [allExistingTags, tagInput, currentTags]);

  const handleAddTag = (rawTag: string) => {
    const normalized = normalizeTag(rawTag);
    if (!normalized) return;
    setTaskData((prev) => {
      const existing = (prev.tags || []).map((t) => t.trim().toLowerCase());
      if (existing.includes(normalized)) {
        return prev;
      }
      return {
        ...prev,
        tags: [...(prev.tags || []), normalized],
      };
    });
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTaskData((prev) => ({
      ...prev,
      tags: (prev.tags || []).filter(
        (t: string) => t.trim().toLowerCase() !== tagToRemove.trim().toLowerCase()
      ),
    }));
  };

  const getNowDateTime = () => {
    const nowTime = now(getLocalTimeZone());
    return new CalendarDateTime(
      nowTime.year,
      nowTime.month,
      nowTime.day,
      nowTime.hour,
      nowTime.minute,
      nowTime.second,
    );
  };

  const todayNoon = getNowDateTime();
  const defaultEndTime = todayNoon.add({ minutes: 30 });

  const hasChanges =
    initialTodo.title !== taskData.title ||
    initialTodo.description !== taskData.description ||
    toNoonISO(initialTodo.fromDate) !== toNoonISO(taskData.fromDate) ||
    toNoonISO(initialTodo.toDate) !== toNoonISO(taskData.toDate) ||
    JSON.stringify(initialTodo.tags ?? []) !== JSON.stringify(taskData.tags ?? []);

  useEffect(() => {
    onDirtyChange?.(hasChanges);
  }, [hasChanges, onDirtyChange]);

  const isBusy = isLoading || isMoving;

  const requestClose = () => {
    if (isBusy || submittingRef.current) return;
    if (onRequestClose) onRequestClose();
    else setTaskData({});
  };

  const finishClose = () => {
    if (onCloseImmediate) onCloseImmediate();
    else setTaskData({});
  };

  const hasSchedule = Boolean(taskData.fromDate || taskData.toDate);
  const schedulePreview = useMemo(() => {
    if (!hasSchedule) return "";
    const locale = prefs.dateFormat === "DD/MM/YYYY" ? "en-GB" : "en-US";
    const hour12 = prefs.timeFormat !== "24";
    const parse = (val?: string | null) => {
      if (!val) return null;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    };
    const from = parse(taskData.fromDate as string | null | undefined);
    const to = parse(taskData.toDate as string | null | undefined);
    const fmtDate = (d: Date) =>
      d.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" });
    const fmtTime = (d: Date) =>
      d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12 });
    if (from && to) {
      const sameDay =
        from.getFullYear() === to.getFullYear() &&
        from.getMonth() === to.getMonth() &&
        from.getDate() === to.getDate();
      if (sameDay) {
        return `${fmtDate(from)} · ${fmtTime(from)} – ${fmtTime(to)}`;
      }
      return `${fmtDate(from)}, ${fmtTime(from)} – ${fmtDate(to)}, ${fmtTime(to)}`;
    }
    const single = from ?? to;
    return single ? `${fmtDate(single)} · ${fmtTime(single)}` : "";
  }, [hasSchedule, prefs.dateFormat, prefs.timeFormat, taskData.fromDate, taskData.toDate]);

  const showScheduleCheckbox = hasSchedule && prefs.moveNoteSchedule === "ask";
  const resolvedIncludeSchedule = !hasSchedule
    ? false
    : prefs.moveNoteSchedule === "always"
    ? true
    : prefs.moveNoteSchedule === "never"
    ? false
    : includeScheduleChoice;

  const openMoveDialog = () => {
    if (isBusy || submittingRef.current) return;
    if (!taskData.title?.trim()) {
      toast.warning("Title Required", "Please provide a title before moving this task");
      titleInputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!moveNoteIdRef.current) {
      moveNoteIdRef.current = crypto.randomUUID();
    }
    setIncludeScheduleChoice(true);
    setMoveError(null);
    onMoveOpen();
  };

  const closeMoveDialog = () => {
    if (isMoving) return;
    setMoveError(null);
    onMoveClose();
  };

  const handleMoveToNote = async () => {
    if (isBusy || submittingRef.current || !taskData.todoId) return;
    const trimmedTitle = taskData.title?.trim() ?? "";
    if (!trimmedTitle) {
      onMoveClose();
      toast.warning("Title Required", "Please provide a title before moving this task");
      titleInputRef.current?.focus({ preventScroll: true });
      return;
    }
    const noteId = moveNoteIdRef.current ?? crypto.randomUUID();
    moveNoteIdRef.current = noteId;

    submittingRef.current = true;
    setMoveError(null);
    setIsMoving(true);
    setIsLoading(true);
    NProgress.start();
    try {
      const response = await axios.post<{ data?: { noteId?: string } }>("/api/todos/moveToNote", {
        todoId: taskData.todoId,
        noteId,
        title: trimmedTitle,
        description: taskData.description ?? "",
        fromDate: taskData.fromDate ?? null,
        toDate: taskData.toDate ?? null,
        tags: currentTags,
        includeSchedule: resolvedIncludeSchedule,
      });
      const createdNoteId = response.data?.data?.noteId ?? noteId;

      // Immediately remove the moved task so counts and filters update smoothly.
      useTodoStore.setState((state) => ({
        allTodos: state.allTodos.filter((t) => t.todoId !== taskData.todoId),
      }));
      moveNoteIdRef.current = null;
      setMoveError(null);
      onDirtyChange?.(false);
      onMoveClose();
      finishClose();

      let toastKey: string | null = null;
      toastKey = toast.success("Task moved to Notes", undefined, {
        timeout: 6000,
        endContent: (
          <Button
            size="sm"
            variant="flat"
            className="shrink-0 rounded-lg bg-light-buttonPrimary/15 px-2.5 text-xs font-semibold text-light-buttonPrimary dark:bg-dark-buttonPrimary/25 dark:text-violet-200"
            onPress={() => {
              if (toastKey) toast.close(toastKey);
              router.push(`/notes?note=${encodeURIComponent(createdNoteId)}`);
            }}
          >
            View Note
          </Button>
        ),
      });

      // Refresh task list in the background without blocking close animation.
      void getAllTodos().then((todos) => {
        if (Array.isArray(todos)) setTodoListData(todos);
      });
    } catch (error) {
      console.error("Move to Notes failed:", error);
      setMoveError("Couldn’t move task to Notes. Please try again.");
    } finally {
      NProgress.done();
      submittingRef.current = false;
      setIsMoving(false);
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (isLoading || submittingRef.current) return;
    try {
      if (!taskData.title?.trim()) {
        toast.warning("Title Required", "Please provide a title for your task");
        titleInputRef.current?.focus({ preventScroll: true });
        return;
      }
      submittingRef.current = true;
      setIsLoading(true);
      NProgress.start();
      const apiHost = "/api";
      const isNew = taskData.mode === "new" || mode === "new";
      const url = isNew
        ? `${apiHost}/todos/addTodo`
        : `${apiHost}/todos/updateTodo`;

      const payload = {
        todoId: taskData.todoId,
        title: taskData.title.trim(),
        description: taskData.description,
        fromDate: taskData.fromDate ?? toNoonISO(todayNoon),
        toDate: taskData.toDate ?? toNoonISO(todayNoon),
        tags: currentTags,
      };

      await axios.post(url, payload);

      const todos = await getAllTodos();
      if (Array.isArray(todos)) setTodoListData(todos);
      else toast.warning("Refresh needed", "Reload to see the latest tasks.");
      toast.success(
        isNew ? "Task Created" : "Task Updated",
        `"${payload.title}" ${isNew ? "added to your list" : "saved successfully"}`
      );
      onDirtyChange?.(false);
      finishClose();
    } catch (error) {
      console.error("Todo operation failed:", error);
      toast.error("Operation Failed", "Could not save task. Please try again.");
    } finally {
      NProgress.done();
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (isLoading || submittingRef.current) return;
    try {
      submittingRef.current = true;
      setIsLoading(true);
      NProgress.start();
      const apiHost = "/api";
      await axios.post(
        `${apiHost}/todos/deleteTodo`,
        { todoId: taskData.todoId },
      );
      const todos = await getAllTodos();
      if (Array.isArray(todos)) setTodoListData(todos);
      else toast.warning("Refresh needed", "Reload to see the latest tasks.");
      toast.success("Task Deleted", `"${taskData.title || "Task"}" has been deleted`);
      onClose();
      onDirtyChange?.(false);
      finishClose();
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Delete Failed", "Could not delete task. Please try again.");
    } finally {
      NProgress.done();
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      if (hasChanges && !isLoading && taskData.title?.trim()) {
        event.preventDefault();
        void handleSave();
      }
    }
  };

  const isNew = mode === "new";

  const formContent = (
    <div className="flex flex-col gap-4 sm:gap-5">
      <Input
        ref={titleInputRef}
        required
        label="Title"
        type="text"
        variant="bordered"
        labelPlacement="outside"
        placeholder="Name your task"
        enterKeyHint="next"
        value={taskData.title ?? ""}
        classNames={{ input: "text-base" }}
        onChange={(e) =>
          setTaskData((prev) => ({ ...prev, title: e.target.value }))
        }
      />
      <fieldset className="min-w-0 rounded-xl border border-[var(--ui-line)] px-3 pb-3 pt-1">
        <legend className="px-1 text-sm font-semibold">Schedule</legend>
        <I18nProvider locale={prefs.dateFormat === "DD/MM/YYYY" ? "en-GB" : "en-US"}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
            <DatePicker
              className="min-w-0"
              popoverProps={{ ...taskCalendarPopover, portalContainer }}
              label="From Date & Time"
              variant="bordered"
              hideTimeZone
              granularity="minute"
              firstDayOfWeek={prefs.weekStart}
              hourCycle={prefs.timeFormat === "24" ? 24 : 12}
              minValue={todayDate}
              value={
                toCalendarDateTimeValue(taskData.fromDate as string | undefined) ??
                todayNoon
              }
              onChange={(date) => {
                const newFrom =
                  date ?? (todayNoon as ZonedDateTime | CalendarDateTime);
                const currentTo =
                  toCalendarDateTimeValue(taskData.toDate as string | undefined) ??
                  defaultEndTime;
                const newTo =
                  currentTo.compare(newFrom) > 0
                    ? currentTo
                    : newFrom.add({ minutes: 30 });
                setTaskData((prev) => ({
                  ...prev,
                  fromDate: toNoonISO(newFrom),
                  toDate: toNoonISO(newTo),
                }));
              }}
            />
            <DatePicker
              className="min-w-0"
              popoverProps={{ ...taskCalendarPopover, portalContainer }}
              label="To Date & Time"
              variant="bordered"
              hideTimeZone
              granularity="minute"
              firstDayOfWeek={prefs.weekStart}
              hourCycle={prefs.timeFormat === "24" ? 24 : 12}
              minValue={todayDate}
              value={
                toCalendarDateTimeValue(taskData.toDate as string | undefined) ??
                defaultEndTime
              }
              onChange={(date) => {
                const currentFrom =
                  toCalendarDateTimeValue(taskData.fromDate as string | undefined) ??
                  todayNoon;
                const newTo =
                  date && date.compare(currentFrom) >= 0
                    ? date
                    : currentFrom.add({ minutes: 30 });
                setTaskData((prev) => ({
                  ...prev,
                  toDate: toNoonISO(newTo),
                }));
              }}
            />
          </div>
        </I18nProvider>
      </fieldset>
      <Textarea
        isClearable
        disableAnimation
        disableAutosize
        rows={2}
        label="Description"
        labelPlacement="outside"
        placeholder="Add details for this task"
        variant="bordered"
        classNames={{
          input: "text-base resize-y min-h-12",
        }}
        value={taskData.description ?? ""}
        onChange={(e) =>
          setTaskData((prev) => ({ ...prev, description: e.target.value }))
        }
        onClear={() => setTaskData((prev) => ({ ...prev, description: "" }))}
      />
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-light-textSecondary dark:text-dark-textSecondary">
          Tags
        </label>

        {currentTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-1">
            {currentTags.map((tag: string) => (
              <Chip
                key={tag}
                variant="flat"
                size="sm"
                onClose={() => handleRemoveTag(tag)}
                className="font-medium text-sm bg-zinc-500/10 text-zinc-800 dark:text-zinc-100"
              >
                #{tag}
              </Chip>
            ))}
          </div>
        )}

        <Autocomplete
          aria-label="Add a tag"
          placeholder={
            currentTags.length > 0
              ? "Add another tag..."
              : "Type or select a tag..."
          }
          size="sm"
          variant="bordered"
          inputProps={{ maxLength: 30, classNames: { input: "text-base" } }}
          popoverProps={{
            portalContainer,
            placement: "bottom-start",
            offset: 6,
            containerPadding: 12,
            shouldFlip: true,
            shouldBlockScroll: false,
            disableAnimation: true,
            updatePositionDeps: [matchingSuggestions.length],
            classNames: { base: "overlay-dialog", content: overlayContent + " task-tag-popover" },
          }}
          listboxProps={{ itemClasses: { base: overlayOption } }}
          allowsCustomValue
          selectedKey={null}
          inputValue={tagInput}
          onInputChange={(value) => setTagInput(value)}
          onSelectionChange={(key) => {
            if (key) {
              handleAddTag(String(key));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (tagInput.trim()) {
                handleAddTag(tagInput);
              }
            }
          }}
          className="w-full"
        >
          {matchingSuggestions.map((suggestion) => (
            <AutocompleteItem key={suggestion} textValue={suggestion}>
              <span className="block truncate">#{suggestion}</span>
            </AutocompleteItem>
          ))}
        </Autocomplete>
      </div>
    </div>
  );

  const deleteModal = (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" backdrop="opaque" scrollBehavior="inside" portalContainer={portalContainer}>
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>Delete Todo</ModalHeader>
            <ModalBody>
              <p className="text-light-textSecondary dark:text-dark-textSecondary text-sm">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-light-textPrimary dark:text-dark-textPrimary">
                  {taskData.title || "this todo"}
                </span>
                ? This action cannot be undone.
              </p>
            </ModalBody>
            <ModalFooter>
              <Button
                variant="bordered"
                className="rounded-lg"
                onPress={onClose}
              >
                Cancel
              </Button>
              <Button
                className="rounded-lg bg-rose-500 text-white border-rose-500"
                isLoading={isLoading}
                onPress={handleDelete}
              >
                Yes, Delete
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );

  const moveModal = (
    <Modal
      isOpen={isMoveOpen}
      onClose={!isMoving ? closeMoveDialog : undefined}
      isDismissable={!isMoving}
      hideCloseButton={isMoving}
      size="sm"
      backdrop="opaque"
      scrollBehavior="inside"
      portalContainer={portalContainer}
      classNames={{ base: "bg-[var(--ui-surface)] border border-[var(--ui-line)]" }}
    >
      <ModalContent>
        {() => (
          <>
            <ModalHeader>Move to Notes?</ModalHeader>
            <ModalBody className="gap-3">
              <p className="text-light-textSecondary dark:text-dark-textSecondary text-sm">
                This task will become a note and will be removed from your task list.
              </p>
              {showScheduleCheckbox && (
                <div className="rounded-lg border border-[var(--ui-line)] bg-light-backgroundColor/60 px-3 py-2.5 dark:bg-dark-backgroundColor/60">
                  <Checkbox
                    isSelected={includeScheduleChoice}
                    isDisabled={isMoving}
                    onValueChange={setIncludeScheduleChoice}
                    color="secondary"
                    classNames={{
                      base: "items-start max-w-full m-0 p-0",
                      label: "text-sm font-medium text-light-textPrimary dark:text-dark-textPrimary",
                    }}
                  >
                    <span className="block leading-tight">Include date and time</span>
                    {schedulePreview && (
                      <span className="mt-1 block text-xs font-normal text-light-textSecondary dark:text-dark-textSecondary">
                        {schedulePreview}
                      </span>
                    )}
                  </Checkbox>
                </div>
              )}
              {moveError && (
                <p
                  role="alert"
                  className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-400"
                >
                  {moveError}
                </p>
              )}
            </ModalBody>
            <ModalFooter>
              <Button
                variant="bordered"
                className="rounded-lg"
                isDisabled={isMoving}
                onPress={closeMoveDialog}
              >
                Cancel
              </Button>
              <Button
                className="rounded-lg bg-light-buttonPrimary font-semibold text-white dark:bg-dark-buttonPrimary"
                isLoading={isMoving}
                isDisabled={isMoving}
                onPress={handleMoveToNote}
              >
                {isMoving ? "Moving…" : "Move to Notes"}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );

  return (
    <div ref={boxRef} onKeyDown={handleKeyDown} className="flex min-h-0 flex-1 flex-col">
      {showDragHandle && (
        <div
          className="task-sheet-handle-wrap flex shrink-0 flex-col items-center pt-2.5 pb-1 sm:hidden"
          onPointerDown={onDragHandlePointerDown}
          onPointerMove={onDragHandlePointerMove}
          onPointerUp={onDragHandlePointerUp}
          onPointerCancel={onDragHandlePointerCancel}
          aria-hidden="true"
        >
          <span className="drag-handle task-sheet-handle" />
        </div>
      )}
      <header
        className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--ui-line)] px-4 py-3 sm:px-6"
        onPointerDown={showDragHandle ? onDragHandlePointerDown : undefined}
        onPointerMove={showDragHandle ? onDragHandlePointerMove : undefined}
        onPointerUp={showDragHandle ? onDragHandlePointerUp : undefined}
        onPointerCancel={showDragHandle ? onDragHandlePointerCancel : undefined}
        style={showDragHandle ? { touchAction: "pan-x" } : undefined}
      >
        <h2 className="text-xl font-bold">{isNew ? "New task" : "Edit task"}</h2>
        <Button
          isIconOnly
          variant="light"
          aria-label="Close task editor"
          className="min-w-10 h-10 active:scale-[0.96] transition-transform duration-100"
          isDisabled={isBusy}
          onPress={requestClose}
        >
          <LuX size={20} />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
        {formContent}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--ui-line)] bg-[var(--ui-surface)] px-3 py-3 pb-[max(0.75rem,var(--task-sheet-safe-bottom,env(safe-area-inset-bottom)))] sm:px-6 sm:pb-3.5">
        {confirmDiscard ? (
          <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-light-textPrimary dark:text-dark-textPrimary">
              Discard unsaved changes?
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="bordered"
                className="h-10 rounded-lg px-3.5 font-medium"
                onPress={onCancelDiscard}
              >
                Keep editing
              </Button>
              <Button
                className="h-10 rounded-lg bg-rose-600 px-3.5 font-semibold text-white hover:bg-rose-700"
                onPress={onConfirmDiscard}
              >
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <>
            {taskData.todoId && (
              <div className="mr-auto flex items-center gap-1">
                <Button
                  isIconOnly
                  variant="light"
                  color="danger"
                  aria-label="Delete task"
                  title="Delete task"
                  className="min-w-10 h-10 active:scale-[0.96] transition-transform duration-100"
                  isDisabled={isBusy}
                  onPress={prefs.confirmDelete ? onOpen : handleDelete}
                >
                  <LuTrash2 size={18} />
                </Button>
                {!isNew && (
                  <Button
                    variant="light"
                    aria-label="Move to Notes"
                    title="Move to Notes"
                    className="h-10 min-w-10 gap-1.5 rounded-lg px-2 text-sm font-medium text-light-textSecondary hover:text-[var(--ui-accent)] dark:text-dark-textSecondary sm:px-3 active:scale-[0.96] transition-transform duration-100"
                    isDisabled={isBusy}
                    onPress={openMoveDialog}
                  >
                    <LuNotebookPen size={18} className="shrink-0" />
                    <span className="hidden sm:inline whitespace-nowrap">Move to Notes</span>
                  </Button>
                )}
              </div>
            )}
            <Button
              variant="bordered"
              className={`h-11 min-w-0 rounded-lg px-3 sm:min-w-20 sm:px-4 active:scale-[0.98] transition-transform duration-100 ${!taskData.todoId ? "ml-auto" : ""}`}
              isDisabled={isBusy}
              onPress={requestClose}
            >
              Close
            </Button>
            <Button
              className="h-11 min-w-0 rounded-lg bg-light-buttonPrimary px-3.5 font-semibold text-white dark:bg-dark-buttonPrimary sm:px-5 active:scale-[0.98] transition-transform duration-100"
              isLoading={isLoading && !isMoving}
              isDisabled={!hasChanges || isBusy}
              onPress={handleSave}
            >
              {isNew ? "Create Task" : "Save Changes"}
            </Button>
          </>
        )}
      </footer>
      {deleteModal}
      {moveModal}
    </div>
  );
}
