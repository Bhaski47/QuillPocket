"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import AuthNotice from "@/components/AuthNotice";
import { HeroProvider } from "./HeroProvider";

import NextTopLoader from "nextjs-toploader";
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NextTopLoader color="#6457F9" height={3} showSpinner={false} />
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <MotionConfig reducedMotion="user">
          <HeroProvider>
            <AuthNotice />
            {children}
          </HeroProvider>
        </MotionConfig>
      </ThemeProvider>
    </>
  );
}
