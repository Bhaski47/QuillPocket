import GeneralPreferences from "@/provider/GeneralPreferences";
import Header from "./_components/Header";
import CheckBox from "./_components/CheckBox";
import MyTasksShell from "./_components/MyTasksShell";
import { getAllTodos } from "@/actions/getAllTodos";
import { redirect } from "next/navigation";
import { getUserDetails } from "@/actions/getUserDetails";
export const dynamic = 'force-dynamic';
export default async function TasksPage() {
  const [todoData, userDetails] = await Promise.all([getAllTodos(), getUserDetails()]);
  if (todoData && "redirect" in todoData) {
    redirect(todoData.redirect);
  }
  if (userDetails && "redirect" in userDetails) {
    redirect(userDetails.redirect);
  }
  return (
    <GeneralPreferences userId={userDetails?.userId}>
      <main className="app-workspace sm:ml-[15%]">
        <MyTasksShell>
          <Header />
          {todoData && userDetails && !("redirect" in todoData) && (
            <CheckBox userDetails={userDetails} initialTodos={todoData} />
          )}
        </MyTasksShell>
      </main>
    </GeneralPreferences>
  );
}
