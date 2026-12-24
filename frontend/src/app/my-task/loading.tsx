import Header from "./_components/Header";
import MyTasksShell from "./_components/MyTasksShell";
import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="app-workspace sm:ml-[15%]" aria-busy="true">
      <p role="status" className="sr-only">Loading tasks…</p>
      <MyTasksShell>
        <div inert><Header loading /></div>
        <div className="ui-panel mt-4 w-full max-w-5xl divide-y divide-[var(--ui-line)] min-[1800px]:col-start-1 min-[1800px]:row-start-2" aria-hidden="true">
          {["w-3/5", "w-2/5", "w-1/2", "w-1/3"].map((width) => (
            <div key={width}>
              <div className="flex h-[64px] items-center gap-4 px-4">
                <Skeleton className="size-5 shrink-0 rounded-[6px]" />
                <Skeleton className={"h-3 " + width} />
                <Skeleton className="ml-auto mr-3 size-3 shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </MyTasksShell>
    </main>
  );
}
