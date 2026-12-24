import type { ReactNode } from "react";

export default function MyTasksShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-gutter">
      <div
        data-my-tasks-grid
        className="relative grid w-full grid-cols-1 items-start gap-x-6 min-[1800px]:grid-rows-[max-content_minmax(0,1fr)] min-[1800px]:grid-cols-[minmax(0,64rem)_minmax(0,1fr)]"
      >
        {children}
      </div>
    </div>
  );
}
