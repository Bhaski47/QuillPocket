import { addToast, closeToast } from "@heroui/react";
import type { ReactNode } from "react";

interface ToastOptions {
  endContent?: ReactNode;
  timeout?: number;
}

function notification(color: "success" | "danger" | "primary" | "warning", defaultTimeout: number) {
  return (title: string, description?: string, options?: ToastOptions) => addToast({
    title,
    description,
    color,
    severity: color,
    timeout: options?.timeout ?? defaultTimeout,
    endContent: options?.endContent,
    shouldShowTimeoutProgress: true,
  });
}

export const toast = {
  success: notification("success", 3500),
  error: notification("danger", 4500),
  info: notification("primary", 3500),
  warning: notification("warning", 4000),
  close: closeToast,
};
