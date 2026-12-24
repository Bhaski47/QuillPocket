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
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { getLocalTimeZone } from "@internationalized/date";
import { toCalendarDateTimeValue, toNoonISO } from "@/utils/FormatTime";
import { LuTrash2, LuX } from "react-icons/lu";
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
}: {
  taskData: taskBoxProps;
  setTaskData: React.Dispatch<React.SetStateAction<taskBoxProps>>;
  mode: "new" | "edit";
  isLoading: boolean;
  setIsLoading: (saving: boolean) => void;
}) {
  const { prefs } = useGeneral();
  // CheckBox remounts the editor when the selected task changes.
  const [initialTodo] = useState(taskData);
  const setTodoListData = useTodoStore((s) => s.setAllTodos);
  const allTodos = useTodoStore((s) => s.allTodos);
  const storeTags = useTodoStore((s) => s.tags);
  const todayDate = today(getLocalTimeZone());
  const { isOpen, onOpen, onClose } = useDisclosure();

  const boxRef = useRef<HTMLDivElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | undefined>(
    undefined,
  );
  const [tagInput, setTagInput] = useState("");

  useLayoutEffect(() => {
    setPortalContainer(boxRef.current?.closest("dialog") ?? undefined);
  }, []);

  // Aggregate all existing tags from allTodos and storeTags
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
  const defaultEndTime = getNowDateTime().add({ minutes: 30 });

  const hasChanges =
    initialTodo.title !== taskData.title ||
    initialTodo.description !== taskData.description ||
    toNoonISO(initialTodo.fromDate) !== toNoonISO(taskData.fromDate) ||
    toNoonISO(initialTodo.toDate) !== toNoonISO(taskData.toDate) ||
    JSON.stringify(initialTodo.tags ?? []) !== JSON.stringify(taskData.tags ?? []);

  const handleSave = async () => {
    try {
      if (!taskData.title?.trim()) {
        toast.warning("Title Required", "Please provide a title for your task");
        return;
      }
      setIsLoading(true);
      NProgress.start();
      const apiHost = "/api";
      const isNew = taskData.mode === "new" || mode === "new";
      const url = isNew
        ? `${apiHost}/todos/addTodo`
        : `${apiHost}/todos/updateTodo`;

      const payload = {
        todoId: taskData.todoId,
        title: taskData.title,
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
        `"${taskData.title}" ${isNew ? "added to your list" : "saved successfully"}`
      );
      setTaskData({});
    } catch (error) {
      console.error("Todo operation failed:", error);
      toast.error("Operation Failed", "Could not save task. Please try again.");
    } finally {
      NProgress.done();
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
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
      setTaskData({});
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Delete Failed", "Could not delete task. Please try again.");
    } finally {
      NProgress.done();
      setIsLoading(false);
    }
  };


  const formContent = (
    <div className="flex flex-col gap-4 sm:gap-5">
      <Input
        required
        label="Title"
        type="text"
        variant="bordered"
        labelPlacement="outside"
        placeholder="Name your task"
        value={taskData.title}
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
        value={taskData.description}
        onChange={(e) =>
          setTaskData((prev) => ({ ...prev, description: e.target.value }))
        }
        onClear={() => setTaskData((prev) => ({ ...prev, description: "" }))}
      />
      {/* Tags Autocomplete Section */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-light-textSecondary dark:text-dark-textSecondary">
          Tags
        </label>

        {/* Tag Chips */}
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

        {/* HeroUI Autocomplete Input */}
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
    <Modal isOpen={isOpen} onClose={onClose} size="sm" backdrop="opaque" portalContainer={portalContainer}>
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

  return (
    <div ref={boxRef} className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--ui-line)] px-4 py-3 sm:px-6">
        <h2 className="text-xl font-bold">{mode === "new" ? "New task" : "Edit task"}</h2>
        <Button isIconOnly variant="light" aria-label="Close task editor" isDisabled={isLoading} onPress={() => setTaskData({})}>
          <LuX size={20} />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
        {formContent}
      </div>
      <footer className="flex shrink-0 items-center gap-2 border-t border-[var(--ui-line)] px-4 py-3 pb-[max(0.75rem,var(--task-sheet-safe-bottom,env(safe-area-inset-bottom)))] sm:px-6 sm:pb-3">
        {taskData.todoId && (
          <Button
            isIconOnly
            variant="light"
            color="danger"
            aria-label="Delete task"
            className="mr-auto"
            isDisabled={isLoading}
            onPress={prefs.confirmDelete ? onOpen : handleDelete}
          >
            <LuTrash2 size={18} />
          </Button>
        )}
        <Button
          variant="bordered"
          className="h-11 rounded-lg"
          isDisabled={isLoading}
          onPress={() => setTaskData({})}
        >
          Close
        </Button>
        <Button
          className="h-11 rounded-lg bg-light-buttonPrimary px-4 font-semibold text-white dark:bg-dark-buttonPrimary"
          isLoading={isLoading}
          isDisabled={!hasChanges || isLoading}
          onPress={handleSave}
        >
          Save Changes
        </Button>
      </footer>
      {deleteModal}
    </div>
  );
}
