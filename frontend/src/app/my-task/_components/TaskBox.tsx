"use client";
import { useGeneral } from "@/provider/GeneralProvider";
import { I18nProvider } from "@react-aria/i18n";
import { getAllTodos } from "@/actions/getAllTodos";
import { normalizeTag, tagColor } from "@/utils/tags";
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
import { useIsPresent } from "framer-motion";
import { overlayContent, overlayOption } from "@/components/OverlayStyles";
import { useMemo, useState } from "react";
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
  classNames: { base: "overlay-dialog", content: overlayContent + " task-calendar-popover" },
} as const;

export default function TaskBox({
  taskData,
  setTaskData,
  mode,
  isLoading,
  editorPosition,
  setIsLoading,
}: {
  taskData: taskBoxProps;
  setTaskData: React.Dispatch<React.SetStateAction<taskBoxProps>>;
  mode: "new" | "edit";
  isLoading: boolean;
  editorPosition: number;
  setIsLoading: (saving: boolean) => void;
}) {
  const { prefs } = useGeneral();
  const present = useIsPresent();
  // CheckBox remounts the editor when the selected task changes.
  const [initialTodo] = useState(taskData);
  const setTodoListData = useTodoStore((s) => s.setAllTodos);
  const allTodos = useTodoStore((s) => s.allTodos);
  const storeTags = useTodoStore((s) => s.tags);
  const calendarPopover = { ...taskCalendarPopover, updatePositionDeps: [editorPosition] };
  const todayDate = today(getLocalTimeZone());
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [tagInput, setTagInput] = useState("");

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
    <div className="flex flex-col gap-4">
      <Input
        required
        label="Title"
        type="text"
        variant="underlined"
        value={taskData.title}
        classNames={{
          input: "text-base",
          inputWrapper:
            "[&:after]:dark:bg-white border-b dark:border-b-white/60",
        }}
        onChange={(e) =>
          setTaskData((prev) => ({ ...prev, title: e.target.value }))
        }
      />
      <Textarea
        isClearable
        disableAnimation
        disableAutosize
        label="Description"
        labelPlacement="outside"
        placeholder="Enter your description"
        variant="bordered"
        classNames={{
          input: "text-base resize-y min-h-[8rem]",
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
                style={tagColor(tag)}
                variant="flat"
                color="primary"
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
            placement: "bottom-start",
            offset: 6,
            containerPadding: 12,
            shouldFlip: true,
            disableAnimation: true,
            updatePositionDeps: [editorPosition, matchingSuggestions.length],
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
      <I18nProvider locale={prefs.dateFormat === "DD/MM/YYYY" ? "en-GB" : "en-US"}>
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3">
          <DatePicker
            popoverProps={calendarPopover}
            label="From Date & Time"
            variant="bordered"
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
            popoverProps={calendarPopover}
            label="To Date & Time"
            variant="bordered"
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
    </div>
  );

  const actionButtons = (
    <div className="sticky bottom-0 bg-light-backgroundColor dark:bg-dark-backgroundColor pt-3 pb-2 border-t border-borderDivider z-20 flex gap-4 w-full mt-auto">
      <Button
        color="default"
        variant="bordered"
        className="rounded-lg flex-1 h-11"
        isDisabled={isLoading}
        onPress={() => setTaskData({})}
      >
        Close
      </Button>
      <Button
        color="default"
        variant="bordered"
        isLoading={isLoading}
        isDisabled={!hasChanges || isLoading}
        className={`rounded-lg flex-1 h-11 transition-colors font-semibold ${
          hasChanges && !isLoading
            ? "bg-light-buttonPrimary dark:bg-dark-buttonPrimary text-white border-light-buttonPrimary dark:border-dark-buttonPrimary cursor-pointer shadow-md"
            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600 border-transparent cursor-not-allowed opacity-60"
        }`}
        onPress={handleSave}
      >
        Save Changes
      </Button>
    </div>
  );
  const deleteModal = (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" backdrop="opaque">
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
    <ModalContent aria-label="Task editor">
      <div inert={!present} className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-light-borderSecondary dark:bg-dark-borderSecondary lg:hidden" />
        <div className="flex items-center justify-between border-b border-light-borderPrimary px-5 py-2 dark:border-dark-borderSecondary">
          <h2 className="text-lg font-bold">{mode === "new" ? "New task" : "Edit task"}</h2>
          <div className="flex">
            {taskData.todoId && (
              <Button isIconOnly variant="light" color="danger" aria-label="Delete task" isDisabled={isLoading} onPress={prefs.confirmDelete ? onOpen : handleDelete}>
                <LuTrash2 size={18} />
              </Button>
            )}
            <Button isIconOnly variant="light" aria-label="Close task editor" isDisabled={isLoading} onPress={() => setTaskData({})}>
              <LuX size={20} />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {formContent}
        </div>
        <div className="px-5 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          {actionButtons}
        </div>
      </div>
      {deleteModal}
    </ModalContent>
  );
}
