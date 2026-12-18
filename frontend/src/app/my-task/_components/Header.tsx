import { Skeleton } from "@/components/Skeleton";
import AddNewTask from "./AddNewTask";
import TaskFilter from "./TaskFilter";

export default function Header({ loading = false }: { loading?: boolean }) {
  return (
    <div className="page-gutter">
      <div className="lg:w-[48%]">
        {loading ? (
          <div className="flex h-[72px] items-center pt-8 pb-2">
            <Skeleton className="h-5 w-28" />
          </div>
        ) : (
          <h1 className="page-title pt-8 pb-2">TO DO&apos;S</h1>
        )}
        <TaskFilter />
        {loading ? (
          <div className="ui-tint flex h-12 items-center gap-3 rounded-xl px-4">
            <Skeleton className="size-5" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        ) : <AddNewTask />}
      </div>
    </div>
  );
}
