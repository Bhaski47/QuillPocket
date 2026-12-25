"use client";

import { useState } from "react";
import { FiCheckCircle, FiDownload, FiShare, FiSmartphone } from "react-icons/fi";
import { usePWAInstall } from "@/hooks/usePWAInstall";

export default function InstallAppRow() {
  const { isInstallable, isInstalled, platform, promptInstall } = usePWAInstall();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    setInstalling(true);
    setStatusMessage(null);
    const accepted = await promptInstall();
    setInstalling(false);
    if (!accepted) {
      setStatusMessage(
        "Install prompt dismissed. You can install anytime from your browser menu."
      );
    }
  };

  return (
    <div className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between md:gap-6">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 id="install-app-label" className="text-lg font-bold">
            Install QuillPocket
          </h2>
          {isInstalled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <FiCheckCircle size={13} aria-hidden />
              Installed
            </span>
          )}
        </div>
        {isInstalled ? (
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
            QuillPocket is already installed on this device.
          </p>
        ) : isInstallable ? (
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
            Add QuillPocket to your home screen or desktop for faster standalone access.
          </p>
        ) : platform === "ios" ? (
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary flex flex-wrap items-center gap-1.5">
            <FiShare className="shrink-0" size={14} aria-hidden />
            <span>
              In Safari, tap <strong>Share</strong> and choose <strong>Add to Home Screen</strong>.
            </span>
          </p>
        ) : platform === "android" ? (
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary flex flex-wrap items-center gap-1.5">
            <FiSmartphone className="shrink-0" size={14} aria-hidden />
            <span>
              In Chrome, open the menu (&#8942;) and tap <strong>Install app</strong> or{" "}
              <strong>Add to Home screen</strong>.
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
            In Chrome or Edge, click the install icon in the address bar or open the browser menu
            and choose <strong>Install QuillPocket</strong>.
          </p>
        )}
        {statusMessage && (
          <p role="status" className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {statusMessage}
          </p>
        )}
      </div>

      {!isInstalled && isInstallable && (
        <button
          type="button"
          onClick={() => void handleInstall()}
          disabled={installing}
          aria-labelledby="install-app-label"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-light-buttonPrimary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-light-buttonHover disabled:opacity-60 dark:bg-dark-buttonPrimary dark:hover:bg-dark-buttonHover active:scale-[0.98]"
        >
          <FiDownload size={16} aria-hidden />
          {installing ? "Installing…" : "Install App"}
        </button>
      )}
    </div>
  );
}
