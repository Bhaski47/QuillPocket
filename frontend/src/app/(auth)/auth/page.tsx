import React from "react";
import Auth from "./_components/Auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const signup = (await searchParams).mode === "signup";

  return (
    <main className="flex flex-row h-svh overflow-hidden">
      <div
        className="ui-tint w-[60vw] items-center px-8 hidden md:flex"
      >
        <div className="mx-auto flex flex-col gap-7 ">
          <h1 className="text-4xl xl:text-6xl font-bold tracking-tight text-[var(--ui-accent)]">Hello Overthinker! ✨</h1>
          <span className="text-lg text-left font-medium text-[var(--ui-muted)]">
            <p>Pause the noise. Start the flow.</p>
            <p>QuillPocket: Where “someday” becomes “done today.”</p>
          </span>
        </div>
      </div>
      <Auth key={String(signup)} signup={signup} />
    </main>
  );
}
