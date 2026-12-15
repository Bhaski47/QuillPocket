import { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  title: "Calendar",
  description: "View your tasks and events",
};

export const viewport: Viewport = {
  themeColor: "#4643B5",
};

export default function CalendarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <div className={`font-manrope`}>
        <div className={`w-full bg-light-backgroundColor dark:bg-dark-backgroundColor`}>{children}</div>
      </div>
  );
}
