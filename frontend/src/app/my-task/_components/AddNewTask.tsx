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
      className="ui-tint flex min-h-11 w-full shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl px-4 font-semibold text-[var(--ui-accent)] transition-colors hover:border-current sm:min-h-12 sm:w-auto"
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
