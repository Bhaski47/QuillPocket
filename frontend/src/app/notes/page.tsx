import { redirect } from "next/navigation";
import { getUserDetails } from "@/actions/getUserDetails";
import UserStoreInit from "../settings/_components/UserStoreInit";
import Notes from "./Notes";

export const metadata = { title: "Notes" };

export default async function NotesPage() {
  const user = await getUserDetails();
  if (user && "redirect" in user) redirect("/auth");
  return (
    <main className="min-h-dvh px-4 py-8 sm:ml-[15%] sm:px-10">
      {user && <UserStoreInit user={user} />}
      <Notes autosave={user?.noteAutosave ?? false} />
    </main>
  );
}
