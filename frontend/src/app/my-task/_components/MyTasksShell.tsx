import type { ReactNode } from "react";

export default function MyTasksShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-gutter">
      <div
        data-my-tasks-grid
        className="relative grid w-full max-w-5xl grid-cols-1 items-start gap-x-6"
      >
        {children}
      </div>
    </div>
  );
}
