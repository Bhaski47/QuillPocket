import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings",
  description: "Customize your settings",
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`overflow-y-hidden font-manrope`}>
      <div className="w-full bg-light-backgroundColor dark:bg-dark-backgroundColor">
        {children}
      </div>
    </div>
  );
}
