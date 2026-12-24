import { Skeleton } from "@/components/Skeleton";
import AddNewTask from "./AddNewTask";
import TaskFilter from "./TaskFilter";

export default function Header({ loading = false }: { loading?: boolean }) {
  return (
    <div className="w-full max-w-5xl min-[1800px]:col-start-1 min-[1800px]:row-start-1">
      <div className="flex flex-col gap-1.5 pt-4 pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-7 sm:pb-2">
        {loading ? (
          <div className="flex h-8 items-center sm:h-9">
            <Skeleton className="h-6 w-28" />
          </div>
        ) : (
          <h1 className="page-title">My Tasks</h1>
        )}
        {loading ? (
          <div className="ui-tint flex h-12 w-full items-center gap-3 rounded-xl px-4 sm:w-44">
            <Skeleton className="size-5" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ) : (
          <AddNewTask />
        )}
      </div>
      <TaskFilter />
    </div>
  );
}
