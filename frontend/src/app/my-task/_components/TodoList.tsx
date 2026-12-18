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
      <div className="flex justify-between items-center py-2">
        <Checkbox
          color="secondary"
          lineThrough
          classNames={{ base: "min-w-0", wrapper: "before:border-zinc-400 dark:before:border-zinc-500", label: "break-words transition-opacity duration-150 group-data-[selected=true]:opacity-60" }}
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
        <button type="button" className="grid size-11 shrink-0 text-[var(--ui-muted)] place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5" aria-label={`Edit ${taskData.title}`} onClick={() => setTaskData(taskData)}>
          <MdOutlineKeyboardArrowRight />
        </button>
      </div>
    </div>
  );
};

export default TodoList;
