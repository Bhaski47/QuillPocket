import GeneralPreferences from "@/provider/GeneralPreferences";
import { redirect } from "next/navigation";
import { getUserDetails } from "@/actions/getUserDetails";
import UserStoreInit from "../settings/_components/UserStoreInit";
import Notes from "./Notes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notes" };

export default async function NotesPage() {
  const user = await getUserDetails();
  if (user && "redirect" in user) redirect("/auth");
  if (!user)
    return (
      <main className="p-10 sm:ml-[15%]" role="alert">
        Couldn’t verify your account.{" "}
        <a className="underline" href="/notes">
          Reload notes
        </a>
      </main>
    );
  return (
    <GeneralPreferences userId={user?.userId}>
      <main className="app-workspace page-gutter py-8 sm:ml-[15%]">
        <UserStoreInit user={user} />
        <Notes
          key={user.userId}
          account={user.userId}
          autosave={user.noteAutosave ?? false}
        />
      </main>
    </GeneralPreferences>
  );
}
