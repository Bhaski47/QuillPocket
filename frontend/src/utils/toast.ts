import { addToast } from "@heroui/react";

function notification(color: "success" | "danger" | "primary" | "warning", timeout: number) {
  return (title: string, description?: string) => addToast({
    title, description, color, severity: color, timeout,
    shouldShowTimeoutProgress: true,
  });
}

export const toast = {
  success: notification("success", 3500),
  error: notification("danger", 4500),
  info: notification("primary", 3500),
  warning: notification("warning", 4000),
};
