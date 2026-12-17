import Divider from "@/utils/Divider";
import AddNewTask from "./AddNewTask";
import TaskFilter from "./TaskFilter";

export default function Header() {
  return (
    <div className="page-gutter">
      <div className="lg:w-[48%]">
        <h1 className="page-title pt-8 pb-2">
          TO DO&apos;S
        </h1>
        <TaskFilter />
        <Divider className="my-2 w-full" />
        <AddNewTask />
        <Divider className="my-2 w-full" />
      </div>
    </div>
  );
}
