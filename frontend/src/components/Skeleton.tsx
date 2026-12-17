export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={"skeleton-block rounded-md " + className} />;
}

export function TagSkeleton() {
  return (
    <div className="tag-filters" aria-hidden="true">
      <Skeleton className="h-[38px] w-[72px] rounded-[9px]" />
      <Skeleton className="h-[38px] w-[65px] rounded-[9px]" />
      <Skeleton className="h-[38px] w-[84px] rounded-[9px]" />
    </div>
  );
}
