"use client";

import { useSyncExternalStore } from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type InstallPlatform = "ios" | "android" | "desktop" | "other";

interface PWAInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstallable: boolean;
  isInstalled: boolean;
  platform: InstallPlatform;
}

const listeners = new Set<() => void>();
let initialized = false;
let state: PWAInstallSnapshot = {
  deferredPrompt: null,
  isInstallable: false,
  isInstalled: false,
  platform: "other",
};

const SERVER_SNAPSHOT: PWAInstallSnapshot = {
  deferredPrompt: null,
  isInstallable: false,
  isInstalled: false,
  platform: "other",
};

function detectInstalled(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectPlatform(): InstallPlatform {
  if (typeof window === "undefined") return "other";
  const ua = window.navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return "desktop";
  return "other";
}

function notify() {
  for (const listener of listeners) listener();
}

function setState(patch: Partial<PWAInstallSnapshot>) {
  state = { ...state, ...patch };
  notify();
}

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  state = {
    deferredPrompt: null,
    isInstallable: false,
    isInstalled: detectInstalled(),
    platform: detectPlatform(),
  };

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    if (detectInstalled()) return;
    setState({
      deferredPrompt: event as BeforeInstallPromptEvent,
      isInstallable: true,
      isInstalled: false,
    });
  });

  window.addEventListener("appinstalled", () => {
    setState({
      deferredPrompt: null,
      isInstallable: false,
      isInstalled: true,
    });
  });

  const mq = window.matchMedia("(display-mode: standalone)");
  const onDisplayModeChange = () => {
    const installed = detectInstalled();
    setState({
      isInstalled: installed,
      ...(installed ? { isInstallable: false, deferredPrompt: null } : {}),
    });
  };
  mq.addEventListener("change", onDisplayModeChange);
}

function subscribe(listener: () => void) {
  ensureInitialized();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): PWAInstallSnapshot {
  ensureInitialized();
  return state;
}

export async function triggerPWAInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  ensureInitialized();
  const promptEvent = state.deferredPrompt;
  if (!promptEvent) return "unavailable";

  // BeforeInstallPromptEvent can only be used once.
  setState({ deferredPrompt: null, isInstallable: false });

  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") {
      setState({ isInstalled: true, isInstallable: false, deferredPrompt: null });
      return "accepted";
    }
    return "dismissed";
  } catch (err) {
    console.error("PWA install prompt failed:", err);
    return "unavailable";
  }
}

export function usePWAInstall() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);

  const promptInstall = async (): Promise<boolean> => {
    const result = await triggerPWAInstall();
    return result === "accepted";
  };

  return {
    isInstallable: snapshot.isInstallable,
    isInstalled: snapshot.isInstalled,
    platform: snapshot.platform,
    promptInstall,
  };
}
