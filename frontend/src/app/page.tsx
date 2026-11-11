import { redirect } from "next/navigation";

export default function Home() {
  redirect("/my-task")
  return (
    <div></div>
  );
}
