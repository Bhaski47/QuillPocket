let cachedDisplayTransition: boolean | undefined;

/**
 * Probes whether the browser genuinely animates `display` transitions
 * (Firefox parses `transition-behavior: allow-discrete` without animating it).
 */
export function canTransitionDisplay(): boolean {
  if (cachedDisplayTransition !== undefined) return cachedDisplayTransition;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransition;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Runs a synchronized exit animation on a native `<dialog>` by toggling
 * `data-closing`, waiting for its panel + backdrop animations to settle,
 * and clearing the flag before calling `onComplete`.
 */
export function animateDialogClose(
  dialog: HTMLDialogElement | null,
  onComplete: () => void,
  timeoutMs = 340,
): () => void {
  if (!dialog || !dialog.open) {
    onComplete();
    return () => {};
  }

  let cancelled = false;
  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    dialog.removeAttribute("data-closing");
    dialog.removeAttribute("data-swiping");
    onComplete();
  };

  if (prefersReducedMotion()) {
    dialog.setAttribute("data-closing", "");
    const timer = window.setTimeout(finish, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }

  dialog.setAttribute("data-closing", "");
  // Force style flush so the closing transition starts immediately.
  void dialog.offsetHeight;

  const animations = dialog.getAnimations({ subtree: true });
  if (animations.length === 0) {
    const timer = window.setTimeout(finish, Math.min(timeoutMs, 220));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }

  const timer = window.setTimeout(finish, timeoutMs);
  Promise.allSettled(animations.map((a) => a.finished)).then(() => {
    window.clearTimeout(timer);
    finish();
  });

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
