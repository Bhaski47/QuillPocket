import { useEffect, useState } from "react";
import { MdCheck, MdContentCopy, MdLink } from "react-icons/md";
import { toast } from "@/utils/toast";
import { siteUrl } from "@/constants/site";

const domain = new URL(siteUrl).host;

export default function ProfileLink({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  const slug = encodeURIComponent(username);
  const url = `${siteUrl}/user/${slug}`;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
      toast.error("Couldn’t copy the URL", "Use the link menu to copy its address.");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <a
        href={username ? url : undefined}
        target="_blank"
        rel="noopener noreferrer"
        title={url}
        aria-label={url}
        className="flex h-11 min-w-0 flex-1 items-center rounded-lg border border-light-borderPrimary bg-white px-3 text-[15px] text-zinc-500 hover:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-dark-borderSecondary dark:bg-dark-background dark:text-zinc-400"
      >
        <MdLink size={20} aria-hidden className="mr-2 shrink-0 text-violet-600 dark:text-violet-400" />
        <span className="hidden truncate sm:block">{domain}</span>
        <span className="shrink-0">/user/</span>
        <span className="truncate font-semibold text-light-textPrimary dark:text-dark-textPrimary">{slug}</span>
      </a>
      <button
        type="button"
        onClick={copyUrl}
        disabled={!username}
        aria-label="Copy public profile URL"
        title={copied ? "Copied" : "Copy URL"}
        className="flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-100 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50 sm:w-28 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20"
      >
        {copied ? <MdCheck size={19} aria-hidden /> : <MdContentCopy size={18} aria-hidden />}
        <span className="sr-only sm:not-sr-only" aria-live="polite">{copied ? "Copied" : "Copy URL"}</span>
      </button>
    </div>
  );
}
