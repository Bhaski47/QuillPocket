/**
 * Centralized motion tokens for NoteQuick / QuillPocket.
 *
 * All transitions favor compositor-only properties (transform, opacity) with
 * strong ease-out entrances and crisp, slightly faster exits.
 */

export const MOTION_EASE = {
  /** Controlled, refined entrance curve shared with segmented indicators. */
  enter: [0.22, 1, 0.36, 1] as const,
  /** Strong ease-out curve for crisp UI exits and interactive controls. */
  exit: [0.23, 1, 0.32, 1] as const,
  /** iOS-style drawer / bottom sheet deceleration curve. */
  drawer: [0.32, 0.72, 0, 1] as const,
} as const;

export const MOTION_DURATION = {
  press: 0.12,
  backdropIn: 0.22,
  backdropOut: 0.18,
  modalIn: 0.28,
  modalOut: 0.19,
  sheetIn: 0.32,
  sheetOut: 0.22,
  sidebarIn: 0.28,
  sidebarOut: 0.22,
  taskIn: 0.28,
  taskOut: 0.2,
} as const;

export const MOTION_SPRING = {
  /** Snap-back or fling settle for touch drag gestures. */
  gestureSettle: {
    type: "spring" as const,
    duration: 0.36,
    bounce: 0.12,
  },
  /** Tight, non-bouncy spring for interactive toggles. */
  snappy: {
    type: "spring" as const,
    stiffness: 420,
    damping: 36,
    mass: 0.8,
  },
} as const;

export const CSS_MOTION_EASE = {
  enter: "cubic-bezier(0.22, 1, 0.36, 1)",
  exit: "cubic-bezier(0.23, 1, 0.32, 1)",
  drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
} as const;
