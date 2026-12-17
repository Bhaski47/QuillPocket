"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { generalCookie, lastPageCookie, parseGeneral, type GeneralPreferences } from "@/constants/general";
import { startupCookie, startupPath, startupPages } from "@/constants/startup";
import { toast } from "@/utils/toast";

const changed = "nq-preferences-changed";

function subscribe(refresh: () => void) {
  window.addEventListener(changed, refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.removeEventListener(changed, refresh);
    window.removeEventListener("focus", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

function read(name: string) {
  try {
    const entry = document.cookie.split("; ").find(item => item.startsWith(name + "="));
    return entry && decodeURIComponent(entry.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

function write(name: string, value: string) {
  try {
    document.cookie = name + "=" + encodeURIComponent(value) +
      "; Path=/; Max-Age=" + (value ? 31536000 : 0) + "; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
    return (read(name) ?? "") === value;
  } catch {
    return false;
  }
}

type Preferences = GeneralPreferences & { startup: string };
const GeneralContext = createContext<{
  prefs: Preferences;
  save: (patch: Partial<Preferences>) => boolean;
} | null>(null);

export function useGeneral() {
  const context = useContext(GeneralContext);
  if (!context) throw new Error("Missing GeneralProvider");
  return context;
}

export function GeneralProvider({ userId, initial, startup, children }: {
  userId?: string;
  initial?: string;
  startup?: string;
  children: ReactNode;
}) {
  const path = usePathname();
  const raw = useSyncExternalStore(subscribe, () => userId ? read(generalCookie(userId)) : undefined, () => initial);
  const page = useSyncExternalStore(subscribe, () => userId ? read(startupCookie(userId)) : undefined, () => startup);
  const prefs = useMemo(() => ({ ...parseGeneral(raw), startup: startupPath(page) }), [raw, page]);

  useEffect(() => {
    if (userId && prefs.remember && startupPages.some(item => item.path === path)) {
      write(lastPageCookie(userId), path);
    }
  }, [userId, prefs.remember, path]);

  function save({ startup, ...updates }: Partial<Preferences>) {
    if (!userId) return false;
    const key = generalCookie(userId);
    const saved = startup
      ? write(startupCookie(userId), startupPath(startup))
      : write(key, JSON.stringify({ ...parseGeneral(read(key)), ...updates }));
    if (!saved) {
      toast.error("Couldn’t save settings", "Allow cookies and try again.");
      return false;
    }
    if (updates.remember === false) write(lastPageCookie(userId), "");
    window.dispatchEvent(new Event(changed));
    return true;
  }

  return <GeneralContext.Provider value={{ prefs, save }}>{children}</GeneralContext.Provider>;
}
