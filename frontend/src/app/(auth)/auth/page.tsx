import React from "react";
import Auth from "./_components/Auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const signup = (await searchParams).mode === "signup";

  return (
    <main className="flex flex-row h-svh overflow-hidden">
      <div
        className="w-[65vw] text-white
       bg-gradient-to-br from-[#4643B5] to-[#131890] hidden md:flex"
      >
        <div className="mx-auto pt-[30vh] flex flex-col gap-7 ">
          <h1 className="text-6xl font-bold">Hello Overthinker! ✨</h1>
          <span className="text-xl text-left font-bold">
            <p>Pause the noise. Start the flow.</p>
            <p>QuillPocket: Where “someday” becomes “done today.”</p>
          </span>
        </div>
      </div>
      <Auth key={String(signup)} signup={signup} />
    </main>
  );
}
