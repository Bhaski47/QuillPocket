import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { generalCookie } from "@/constants/general";
import { startupCookie } from "@/constants/startup";
import { GeneralProvider } from "./GeneralProvider";

export default async function GeneralPreferences({ userId, children }: {
  userId?: string;
  children: ReactNode;
}) {
  const jar = await cookies();
  return (
    <GeneralProvider
      key={userId}
      userId={userId}
      initial={userId ? jar.get(generalCookie(userId))?.value : undefined}
      startup={userId ? jar.get(startupCookie(userId))?.value : undefined}
    >
      {children}
    </GeneralProvider>
  );
}
