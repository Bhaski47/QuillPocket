import { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Tasks",
  description: "Add Your Todo's",
};

export const viewport: Viewport = {
  themeColor: "#4643B5",
};

export default function TaskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`font-manrope`}>
      <div
        className={`w-full bg-light-backgroundColor dark:bg-dark-backgroundColor`}
      >
        {children}
      </div>
    </div>
  );
}
