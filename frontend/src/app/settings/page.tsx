import GeneralPreferences from "@/provider/GeneralPreferences";
import TabNavigate from "@/app/settings/_components/TabNavigate";
import { redirect } from "next/navigation";
import { getUserDetails } from "@/actions/getUserDetails";
import UserStoreInit from "./_components/UserStoreInit";
export const dynamic = 'force-dynamic';
export default async function SettingsPage() {
  const userDetails = await getUserDetails();
  if (userDetails && "redirect" in userDetails) {
    redirect("/auth");
  }
  return (
    <GeneralPreferences userId={userDetails?.userId}>
      <main className="sm:ml-[15%] min-h-dvh">
        <h1 className="page-title page-gutter pt-8 pb-4">
          SETTINGS
        </h1>
        {userDetails && <UserStoreInit user={userDetails} />}
        {userDetails && <TabNavigate userDetails={userDetails} />}
      </main>
    </GeneralPreferences>
  );
}
