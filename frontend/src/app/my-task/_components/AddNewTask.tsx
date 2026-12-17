"use client";
import { IoAddOutline } from "react-icons/io5";
import { useTodoStore } from "@/store/useTodoStore";
import {
  CalendarDateTime,
  getLocalTimeZone,
  now,
} from "@internationalized/date";
import { toNoonISO } from "@/utils/FormatTime";

function AddNewTask() {
  const setCurrentTodo = useTodoStore((s) => s.setCurrentTodo);

  return (
    <button
      type="button"
      className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5"
      onClick={() => {
        const nowTime = now(getLocalTimeZone());
        const nowDt = new CalendarDateTime(
          nowTime.year,
          nowTime.month,
          nowTime.day,
          nowTime.hour,
          nowTime.minute,
          nowTime.second,
        );
        const endDt = nowDt.add({ minutes: 30 });
        setCurrentTodo({
          title: "",
          description: "",
          fromDate: toNoonISO(nowDt),
          toDate: toNoonISO(endDt),
          tags: [],
          mode: "new",
        });
      }}
    >
      <IoAddOutline size={20} />
      Add New Task
    </button>
  );
}

export default AddNewTask;
