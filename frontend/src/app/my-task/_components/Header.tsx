import { Skeleton } from "@/components/Skeleton";
import Divider from "@/utils/Divider";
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
        <Divider className="my-2 w-full" />
        {loading ? (
          <div className="flex h-11 items-center gap-3 px-2">
            <Skeleton className="size-5" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        ) : <AddNewTask />}
        <Divider className="my-2 w-full" />
      </div>
    </div>
  );
}
