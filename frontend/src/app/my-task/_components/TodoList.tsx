import { Checkbox } from "@heroui/react";
import React from "react";
import { MdOutlineKeyboardArrowRight } from "react-icons/md";
import Divider from "@/utils/Divider";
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
      className="flex flex-col sm:w-[40.8%] cursor-pointer"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("label, button")) setTaskData(taskData);
      }}
    >
      <div className="flex justify-between items-center py-4">
        <Checkbox
          color="secondary"
          lineThrough={true}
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
        <button type="button" aria-label={`Edit ${taskData.title}`} onClick={() => setTaskData(taskData)}>
          <MdOutlineKeyboardArrowRight />
        </button>
      </div>
      <Divider className="w-full" />
    </div>
  );
};

export default TodoList;
