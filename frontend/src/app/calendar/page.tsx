
import GeneralPreferences from "@/provider/GeneralPreferences";
import { getUserDetails } from "@/actions/getUserDetails";
import { redirect } from "next/navigation";
import CalendarComponent from "./_components/Calendar";

export const dynamic = 'force-dynamic';
export default async function CalendarPage() {
  const userDetails = await getUserDetails();
  if (userDetails && "redirect" in userDetails) {
    redirect(userDetails.redirect);
  }


  return (
    <GeneralPreferences userId={userDetails?.userId}>
      <main className="sm:ml-[15%] min-h-dvh page-gutter">
        {userDetails && <CalendarComponent userDetails={userDetails} />}
      </main>
    </GeneralPreferences>
  );
}
