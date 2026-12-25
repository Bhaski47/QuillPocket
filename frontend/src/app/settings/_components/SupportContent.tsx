"use client";

import {
  LuArrowUpRight,
  LuBug,
  LuCircleDot,
  LuInfo,
  LuLightbulb,
  LuMessageSquare,
} from "react-icons/lu";
import { FaGithub } from "react-icons/fa6";
import Logo from "@/components/Logo";
import {
  APP_VERSION,
  GITHUB_LINKS,
  HAS_PUBLISHED_RELEASES,
} from "@/constants/github";

const supportItems = [
  {
    key: "bug",
    title: "Report a Bug",
    description: "Report an issue with QuillPocket.",
    href: GITHUB_LINKS.bugReport,
    Icon: LuBug,
  },
  {
    key: "feature",
    title: "Request a Feature",
    description: "Suggest something you'd like to see in QuillPocket.",
    href: GITHUB_LINKS.featureRequest,
    Icon: LuLightbulb,
  },
  {
    key: "feedback",
    title: "Send Feedback",
    description: "Share your thoughts and suggestions.",
    href: GITHUB_LINKS.feedback,
    Icon: LuMessageSquare,
  },
  {
    key: "repo",
    title: "QuillPocket on GitHub",
    description: "Explore the source code, contribute, or connect with us.",
    href: GITHUB_LINKS.repo,
    Icon: FaGithub,
  },
  {
    key: "issues",
    title: "View Issues",
    description: "Explore reported bugs and feature requests.",
    href: GITHUB_LINKS.issues,
    Icon: LuCircleDot,
  },
] as const;

export default function SupportContent() {
  return (
    <section
      aria-label="Support"
      className="mx-4 sm:mx-8 divide-y divide-light-borderPrimary dark:divide-dark-borderSecondary"
    >
      <div className="py-5">
        <h2 className="text-lg font-bold">Support</h2>
        <p className="mt-1.5 flex items-start gap-2 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
          <LuInfo size={16} className="mt-0.5 shrink-0 text-[var(--ui-muted)]" aria-hidden />
          <span>
            GitHub issues are public. Please avoid sharing passwords, personal notes, tasks, or
            any private information.
          </span>
        </p>
      </div>

      <div className="divide-y divide-light-borderPrimary dark:divide-dark-borderSecondary">
        {supportItems.map(({ key, title, description, href, Icon }) => (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-16 items-center gap-4 rounded-lg px-2 py-4 -mx-2 transition-colors duration-150 hover:bg-zinc-500/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--ui-line)] bg-light-backgroundColor text-light-textPrimary dark:bg-dark-backgroundColor dark:text-dark-textPrimary">
              <Icon size={20} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-base font-semibold text-light-textPrimary dark:text-dark-textPrimary">
                {title}
              </div>
              <p className="mt-0.5 text-sm leading-5 text-zinc-600 dark:text-dark-textSecondary">
                {description}
              </p>
            </div>
            <LuArrowUpRight
              size={18}
              className="shrink-0 text-[var(--ui-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-light-textPrimary dark:group-hover:text-dark-textPrimary"
              aria-hidden
            />
          </a>
        ))}
      </div>

      <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Logo variant="icon" size={28} className="cursor-default" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-light-textPrimary dark:text-dark-textPrimary">
              QuillPocket
            </div>
            <div className="text-xs text-zinc-600 dark:text-dark-textSecondary">
              Version {APP_VERSION}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
          <a
            href={GITHUB_LINKS.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ui-accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
          >
            GitHub Repository
            <LuArrowUpRight size={14} aria-hidden />
          </a>
          {HAS_PUBLISHED_RELEASES && (
            <a
              href={GITHUB_LINKS.releases}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--ui-accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
            >
              Release Notes
              <LuArrowUpRight size={14} aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
