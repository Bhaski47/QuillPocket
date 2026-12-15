import { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Settings",
  description: "Customize your settings",
};

export const viewport: Viewport = {
  themeColor: "#4643B5",
  // colorScheme:'only light'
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
