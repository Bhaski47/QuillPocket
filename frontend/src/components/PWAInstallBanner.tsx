"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { FiDownload, FiX } from "react-icons/fi";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import Logo from "./Logo";

const DISMISS_KEY = "pwa-banner-dismissed";

export default function PWAInstallBanner() {
  const { isInstallable, isInstalled, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() =>
    typeof window !== "undefined" && localStorage.getItem(DISMISS_KEY) === "true");

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "true");
    setDismissed(true);
  };

  const handleInstall = async () => {
    const success = await promptInstall();
    if (success) {
      setDismissed(true);
    }
  };

  const reduced = useReducedMotion();
  const offset = reduced ? "none" : "translateY(12px)";

  return (
    <AnimatePresence>
      {isInstallable && !isInstalled && !dismissed && (
        <motion.div
          initial={{ transform: offset, opacity: 0 }}
          animate={{ transform: "translateY(0px)", opacity: 1 }}
          exit={{ transform: offset, opacity: 0, transition: { duration: 0.14 } }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50"
        >
          <div className="bg-light-backgroundColor dark:bg-dark-backgroundColor border border-light-borderPrimary dark:border-dark-borderPrimary rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Logo variant="icon" size="sm" />
                <div>
                  <h4 className="text-sm font-bold text-light-textPrimary dark:text-dark-textPrimary">
                    Install NoteQuick
                  </h4>
                  <p className="text-xs text-light-textSecondary dark:text-dark-textSecondary">
                    Open NoteQuick from your home screen
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="text-light-iconMuted dark:text-dark-iconMuted hover:text-light-textPrimary dark:hover:text-dark-textPrimary p-1.5 rounded-lg transition-colors"
                aria-label="Dismiss banner"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleInstall}
                className="flex-1 flex items-center justify-center gap-2 bg-light-buttonPrimary hover:bg-light-buttonHover dark:bg-dark-buttonPrimary dark:hover:bg-dark-buttonHover text-white py-2 px-4 rounded-xl text-xs font-semibold shadow-sm transition-colors"
              >
                <FiDownload size={14} />
                Install App
              </button>
              <button
                onClick={handleDismiss}
                className="px-3 py-2 text-xs font-medium text-light-textSecondary dark:text-dark-textSecondary hover:text-light-textPrimary dark:hover:text-dark-textPrimary transition-colors"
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
