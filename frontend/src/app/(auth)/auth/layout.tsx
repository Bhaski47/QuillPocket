import React from "react";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="h-svh w-full overflow-hidden bg-light-backgroundColor dark:bg-dark-background text-light-textPrimary dark:text-dark-textPrimary transition-colors">
      {children}
    </div>
  );
}
