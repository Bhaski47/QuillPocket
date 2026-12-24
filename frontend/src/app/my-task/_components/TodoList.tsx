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

const TodoList: React.FC<TodoListProps> = ({
  taskData,
  setTaskData,
}) => {
  const [saving, setSaving] = React.useState(false);
  return (
    <div
      className="task-row flex flex-col cursor-pointer px-4"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("label, button")) setTaskData(taskData);
      }}
    >
      <div className="flex items-start justify-between gap-3 py-3 sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="min-w-0 flex-1">
            <Checkbox
              color="secondary"
              lineThrough
              classNames={{
                base: "m-0 inline-flex max-w-full min-w-0 items-start gap-2.5 p-0",
                wrapper: "mt-0.5 shrink-0 before:border-zinc-400 dark:before:border-zinc-500",
                label: "min-w-0 shrink justify-start text-left break-words [overflow-wrap:anywhere] text-[0.95rem] font-medium leading-snug transition-opacity duration-150 group-data-[selected=true]:opacity-60",
              }}
              isSelected={taskData?.status === TodoStatus.COMPLETED}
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
            >
              {taskData.title}
            </Checkbox>
            {taskData.description && (
              <p className="mt-0.5 hidden truncate pl-7 text-sm text-[var(--ui-muted)] md:block">
                {taskData.description}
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
        <button type="button" className="grid size-11 shrink-0 text-[var(--ui-muted)] place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5" aria-label={`Edit ${taskData.title}`} onClick={() => setTaskData(taskData)}>
          <MdOutlineKeyboardArrowRight />
        </button>
      </div>
    </div>
  );
};

export default TodoList;
