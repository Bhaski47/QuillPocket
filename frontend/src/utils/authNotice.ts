const storageKey = "quillpocket:auth-notice";
const maxAgeMs = 30_000;

export function clearAuthNotice() {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Authentication still works when storage is unavailable.
  }
}

type Action = "login" | "logout";

export function rememberAuthNotice(action: Action) {
  try {
    sessionStorage.setItem(storageKey, `${action}:${Date.now()}`);
  } catch {
    // Authentication still works when storage is unavailable.
  }
}

export function consumeAuthNotice(action: Action) {
  try {
    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return false;
    sessionStorage.removeItem(storageKey);
    const [kind, timestamp] = stored.split(":");
    const age = Date.now() - Number(timestamp);
    return kind === action && age >= 0 && age < maxAgeMs;
  } catch {
    return false;
  }
}
