import Link from "next/link";
import Logo from "@/components/Logo";
import type { Props } from "@/types/profile";
import { MdOutlineCheckCircle, MdOutlineDelete, MdOutlineSchedule } from "react-icons/md";
import NavCard from "./NavCard";

export default function ProfilePage({ data }: Props) {
  const active = data.activeTodoCount ?? 0;
  const completed = data.completedTodoCount ?? 0;
  const removed = data.removedTodoCount ?? 0;
  const initials = Array.from(data.userName).slice(0, 2).join("").toUpperCase();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-12">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link href="/" className="flex rounded-lg focus-visible:ring-2 focus-visible:ring-violet-500">
          <Logo size={30} />
        </Link>
        <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Public profile</span>
      </header>

      <article className="rounded-3xl border border-light-borderPrimary bg-white p-5 shadow-sm dark:border-dark-borderSecondary dark:bg-dark-background sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-light-buttonPrimary to-violet-700 text-2xl font-bold text-white sm:size-20 sm:text-3xl" aria-hidden>
            {initials}
          </div>
          <div className="order-last w-full min-w-0 [overflow-wrap:anywhere] sm:order-none sm:flex-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{data.name || data.userName}</h1>
            {data.name && <p className="mt-1 text-zinc-600 dark:text-zinc-400">@<span>{data.userName}</span></p>}
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
            <span className="size-2 rounded-full bg-emerald-500" />
            Active account
          </span>
        </div>
        {data.description && (
          <p className="mt-5 whitespace-pre-wrap leading-7 text-zinc-600 [overflow-wrap:anywhere] dark:text-zinc-300">{data.description}</p>
        )}

        <section aria-labelledby="task-overview" className="mt-6 border-t border-light-borderPrimary pt-6 dark:border-dark-borderSecondary sm:mt-8 sm:pt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="task-overview" className="text-lg font-bold">Task overview</h2>
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{active + completed + removed} total</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            <NavCard name="Active" values={active} icon={MdOutlineSchedule} color="text-violet-600 dark:text-violet-400" />
            <NavCard name="Completed" values={completed} icon={MdOutlineCheckCircle} color="text-emerald-700 dark:text-emerald-400" />
            <NavCard name="Removed" values={removed} icon={MdOutlineDelete} color="text-rose-600 dark:text-rose-400" />
          </dl>
        </section>
      </article>
    </main>
  );
}
