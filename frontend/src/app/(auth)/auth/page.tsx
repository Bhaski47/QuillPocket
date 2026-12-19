import React from "react";
import Auth from "./_components/Auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const signup = (await searchParams).mode === "signup";

  return (
    <main className="flex flex-row h-svh overflow-hidden">
      <div className="hidden w-[60vw] items-center bg-gradient-to-br from-[#4643B5] to-[#131890] px-8 text-white md:flex">
        <div className="mx-auto flex flex-col gap-7 ">
          <h1 className="text-4xl xl:text-6xl font-bold tracking-tight">Hello Overthinker! ✨</h1>
          <span className="text-lg text-left font-medium">
            <p>Pause the noise. Start the flow.</p>
            <p>QuillPocket: Where “someday” becomes “done today.”</p>
          </span>
        </div>
      </div>
      <Auth key={String(signup)} signup={signup} />
    </main>
  );
}
