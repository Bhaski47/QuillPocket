import Header from "./_components/Header";
import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="app-workspace sm:ml-[15%]" aria-busy="true">
      <p role="status" className="sr-only">Loading tasks…</p>
      <div inert><Header loading /></div>
      <div className="page-gutter" aria-hidden="true">
        <div className="ui-panel mt-4 divide-y divide-[var(--ui-line)] lg:w-[48%]">
          {["w-3/5", "w-2/5", "w-1/2", "w-1/3"].map((width) => (
            <div key={width}>
              <div className="flex h-[60px] items-center gap-3 px-4">
                <Skeleton className="size-5 shrink-0 rounded-[6px]" />
                <Skeleton className={"h-3 " + width} />
                <Skeleton className="ml-auto mr-3 size-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
