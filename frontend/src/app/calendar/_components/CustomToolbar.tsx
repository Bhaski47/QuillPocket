import { useGeneral } from "@/provider/GeneralProvider";
import moment from "moment";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa6";

function CustomToolbar({ date, onNavigate }: { date: Date; onNavigate: (date: Date) => void }) {
  const { prefs } = useGeneral();
  const formattedDate = moment(date).format("MMMM YYYY");
  const weekNumber = prefs.weekStart === "mon" ? moment(date).isoWeek() : moment(date).week();

  return (
    <div className="pt-5 pb-1.5 sm:pt-7 sm:pb-2 w-full flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-5">
      <h1 className="page-title">
        {formattedDate} / W{weekNumber}
      </h1>
      <div className="flex gap-1 max-sm:ml-auto">
        <button
          className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          aria-label="Previous week"
          onClick={() => onNavigate(moment(date).subtract(1, "week").toDate())}
        >
          <FaArrowLeft />
        </button>
        <button
          className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          aria-label="Next week"
          onClick={() => onNavigate(moment(date).add(1, "week").toDate())}
        >
          <FaArrowRight />
        </button>
      </div>
    </div>
  );
}

export default CustomToolbar;
