import { Checkbox } from "@heroui/react";
import React from "react";
import { MdOutlineKeyboardArrowRight } from "react-icons/md";
import { taskBoxProps } from "@/types";
import axios from "axios";
import { useTodoStore } from "@/store/useTodoStore";
import { TodoStatus } from "@/enum/TodoStatus";
import { toast } from "@/utils/toast";

interface TodoListProps {
  taskData: taskBoxProps;
  setTaskData: (data: taskBoxProps) => void;
}

function toSingleLinePreview(raw?: string): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim();
}

const TodoList: React.FC<TodoListProps> = ({
  taskData,
  setTaskData,
}) => {
  const [saving, setSaving] = React.useState(false);
  const isCompleted = taskData?.status === TodoStatus.COMPLETED;
  const descriptionPreview = toSingleLinePreview(taskData.description);
  const hasDescription = descriptionPreview.length > 0;

  return (
    <div
      className="task-row flex flex-col cursor-pointer px-4"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("[data-task-checkbox], button")) {
          setTaskData(taskData);
        }
      }}
    >
      {/* Consistent 3-column row: fixed checkbox | flexible title+description | fixed arrow */}
      <div className="flex h-[68px] items-center gap-3 md:h-auto md:min-h-[68px] md:gap-4 md:py-3">
        {/* Left: fixed-width vertically centered checkbox */}
        <div
          data-task-checkbox
          className="flex shrink-0 items-center justify-center"
        >
          <Checkbox
            color="secondary"
            aria-label={`Mark ${taskData.title} as ${isCompleted ? "incomplete" : "complete"}`}
            classNames={{
              base: "m-0 p-0 inline-flex items-center justify-center",
              wrapper: "m-0 shrink-0 before:border-zinc-400 dark:before:border-zinc-500",
            }}
            isSelected={isCompleted}
            isDisabled={saving}
            onValueChange={async (isSelected) => {
              const todoId = taskData.todoId;
              if (!todoId || saving) return;
              const status = isSelected ? TodoStatus.COMPLETED : TodoStatus.ACTIVE;
              setSaving(true);
              try {
                await axios.post("/api/todos/updateTodo", { todoId, status });
                useTodoStore.setState(({ allTodos, currentTodo }) => ({
                  allTodos: allTodos.map((todo) => todo.todoId === todoId ? { ...todo, status } : todo),
                  currentTodo: currentTodo.todoId === todoId ? { ...currentTodo, status } : currentTodo,
                }));
                toast.success(isSelected ? "Task Completed" : "Task Reopened", taskData.title ?? "");
              } catch {
                toast.error("Update failed", "The task status was not changed. Please try again.");
              } finally {
                setSaving(false);
              }
            }}
          />
        </div>

        {/* Center: title and description share the exact same parent & left alignment */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-[3px]">
            <span
              className={`block w-fit max-w-full min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-left text-[0.95rem] font-medium leading-[1.3] text-light-textPrimary transition-opacity duration-150 dark:text-dark-textPrimary md:whitespace-normal md:overflow-visible md:text-clip md:break-words md:[overflow-wrap:anywhere] md:leading-snug ${
                isCompleted
                  ? "opacity-60 [text-decoration-line:line-through] [text-decoration-thickness:1.5px]"
                  : ""
              }`}
            >
              {taskData.title}
            </span>
            {hasDescription && (
              <p
                className={`min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-left text-[0.78rem] leading-[1.3] text-[var(--ui-muted)] md:text-sm md:leading-normal ${
                  isCompleted ? "opacity-60" : ""
                }`}
              >
                {descriptionPreview}
              </p>
            )}
          </div>
          {Array.isArray(taskData.tags) && taskData.tags.length > 0 && (
            <div className="hidden max-w-[42%] shrink-0 items-center justify-end gap-1.5 overflow-hidden md:flex">
              {taskData.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="min-w-0 max-w-[9rem] truncate rounded-full bg-zinc-500/10 px-2 py-0.5 text-xs font-medium text-[var(--ui-muted)]"
                >
                  #{tag}
                </span>
              ))}
              {taskData.tags.length > 3 && (
                <span className="shrink-0 text-xs text-[var(--ui-muted)]">
                  +{taskData.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: fixed-width vertically centered arrow */}
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-lg text-[var(--ui-muted)] hover:bg-black/5 dark:hover:bg-white/5"
          aria-label={`Edit ${taskData.title}`}
          onClick={() => setTaskData(taskData)}
        >
          <MdOutlineKeyboardArrowRight />
        </button>
      </div>
    </div>
  );
};

export default TodoList;
