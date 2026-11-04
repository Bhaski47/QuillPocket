"use client";

import { useEffect } from "react";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // In development: unregister any existing service worker and clear caches
    // so it never interferes with dev server / hot reload / auth flows
    if (!IS_PRODUCTION) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
      caches.keys().then((keys) => {
        for (const key of keys) {
          caches.delete(key);
        }
      });
      return;
    }

    // Production only: register the service worker
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          // Force the new service worker to take over immediately
          // This ensures the PWA fix is applied on next load
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "activated" &&
                  navigator.serviceWorker.controller
                ) {
                  // New SW activated — reload to apply updated caching rules
                  // Only auto-reload if the page is not in the middle of a form
                  const activeElement = document.activeElement;
                  const isFormFocused =
                    activeElement instanceof HTMLInputElement ||
                    activeElement instanceof HTMLTextAreaElement;
                  if (!isFormFocused) {
                    window.location.reload();
                  }
                }
              });
            }
          });

          // Periodic update check every hour
          setInterval(() => {
            registration.update();
          }, 60 * 60 * 1000);
        })
        .catch((error) => {
          console.error("Service Worker registration failed:", error);
        });
    });
  }, []);

  return null;
}
