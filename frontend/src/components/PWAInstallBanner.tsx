"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { FiDownload, FiX } from "react-icons/fi";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { MOTION_DURATION, MOTION_EASE } from "@/constants/motion";
import Logo from "./Logo";

const DISMISS_KEY = "pwa-banner-dismissed-at";
const DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function isRecentlyDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export default function PWAInstallBanner() {
  const { isInstallable, isInstalled, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => isRecentlyDismissed());
  const reduced = useReducedMotion();

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Storage unavailable
    }
    setDismissed(true);
  };

  const handleInstall = async () => {
    const success = await promptInstall();
    if (success) {
      setDismissed(true);
    }
  };

  const offset = reduced ? "none" : "translateY(14px)";

  return (
    <AnimatePresence>
      {isInstallable && !isInstalled && !dismissed && (
        <motion.div
          role="region"
          aria-label="Install QuillPocket"
          initial={{ transform: offset, opacity: 0 }}
          animate={{ transform: "translateY(0px)", opacity: 1 }}
          exit={{ transform: offset, opacity: 0, transition: { duration: MOTION_DURATION.backdropOut, ease: MOTION_EASE.exit } }}
          transition={{ duration: MOTION_DURATION.modalIn, ease: MOTION_EASE.enter }}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-50"
        >
          <div className="bg-[var(--ui-surface)] border border-[var(--ui-line)] rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Logo variant="icon" size="sm" />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-light-textPrimary dark:text-dark-textPrimary">
                    Install QuillPocket
                  </h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300">
                    Launch faster right from your home screen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                className="grid size-9 shrink-0 place-items-center text-light-iconMuted dark:text-dark-iconMuted hover:text-light-textPrimary dark:hover:text-dark-textPrimary rounded-lg transition-colors"
                aria-label="Dismiss install banner"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleInstall}
                className="flex-1 flex items-center justify-center gap-2 bg-light-buttonPrimary hover:bg-light-buttonHover dark:bg-dark-buttonPrimary dark:hover:bg-dark-buttonHover text-white py-2.5 px-4 rounded-xl text-xs font-semibold shadow-sm transition-colors active:scale-[0.98]"
              >
                <FiDownload size={14} />
                Install App
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="px-3 py-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-light-textPrimary dark:hover:text-dark-textPrimary transition-colors"
              >
                Not now
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
