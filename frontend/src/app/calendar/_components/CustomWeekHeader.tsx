import moment from "moment";
import { HeaderProps } from "react-big-calendar";

const CustomWeekHeader = ({ date }: HeaderProps) => {
  const date1 = moment(date).format("DD");
  const day = moment(date).format("ddd");
  return (
    <div
      className="flex h-20 items-center flex-col text-center font-bold cursor-default lg:h-32"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <h1
        className="text-2xl lg:text-[2.75rem] lg:leading-[2.75rem] text-light-textSecondary dark:text-dark-textSecondary"
      >
        {date1}
      </h1>
      <p className="text-sm self-center text-light-textSecondary dark:text-dark-textSecondary">
        {day}
      </p>
      <div className="bg-light-textSecondary dark:bg-dark-textSecondary h-[30%] w-1 self-center"></div>
    </div>
  );
};

export default CustomWeekHeader;
