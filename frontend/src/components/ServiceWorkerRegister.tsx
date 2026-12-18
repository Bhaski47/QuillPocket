"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    // Older versions persisted private profile fields across sign-outs.
    try {
      localStorage.removeItem("notequick-user-store");
    } catch {
      // Storage may be unavailable in a restricted standalone browsing context.
    }
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistration("/").then((registration) => registration?.unregister());
      return;
    }

    const serviceWorker = navigator.serviceWorker.register("/sw.js", { scope: "/" });
    serviceWorker.catch((error) => console.error("Service worker registration failed", error));
    const timer = window.setInterval(() => {
      serviceWorker.then((registration) => registration.update()).catch(() => {});
    }, 3600000);
    return () => window.clearInterval(timer);
  }, []);

  return null;
}
