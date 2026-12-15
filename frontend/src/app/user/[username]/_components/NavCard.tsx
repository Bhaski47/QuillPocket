import type { navCardProps } from "@/types/profile";

export default function NavCard({ name, values, icon: Icon, color }: navCardProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-zinc-800 sm:flex-col sm:items-start sm:p-5">
      <dt className="flex items-center gap-2 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
        <Icon size={20} className={color} aria-hidden />
        {name}
      </dt>
      <dd className="min-w-0 text-xl font-bold tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{values}</dd>
    </div>
  );
}
