import { Skeleton } from "@/components/Skeleton";

export function NoteCardSkeletons({ view }: { view: string }) {
  return (
    <section aria-busy="true">
      <p className="sr-only" role="status">Loading notes…</p>
      <div aria-hidden="true">
        <div className="mb-3 flex h-6 items-center">
          <Skeleton className="h-3.5 w-24" />
        </div>
        <div className={"note-cards " + view}>
          {Array.from({ length: 6 }, (_, index) => (
            <article key={index}>
              <div className="note-open">
                <strong><Skeleton className="h-3.5 w-3/4 align-middle" /></strong>
                <div className="skeleton-excerpt">
                  <Skeleton className="h-2.5 w-11/12" />
                  <Skeleton className="h-2.5 w-3/5" />
                </div>
                <div className="card-foot">
                  <Skeleton className="h-3 w-10" />
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="ml-auto h-2.5 w-20 shrink-0" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
