"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startupPages } from "@/constants/startup";
import { consumeAuthNotice } from "@/utils/authNotice";
import { toast } from "@/utils/toast";

export default function AuthNotice() {
  const pathname = usePathname();

  useEffect(() => {
    // The proxy authenticates every startup route before rendering it.
    if (startupPages.some(({ path }) => path === pathname) && consumeAuthNotice("login")) {
      toast.success("Login successful", "Welcome back to QuillPocket!");
    } else if (pathname === "/auth" && consumeAuthNotice("logout")) {
      toast.success("Logout successful", "You’re signed out of QuillPocket.");
    }
  }, [pathname]);

  return null;
}
