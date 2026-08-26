import { redirect } from "next/navigation";
import { getSessions } from "@/server/actions/admin/getdata";
import TabulationPage from "@/components/school/pages/Tabulation.page";

export default async function Page() {
  const sessions = await getSessions();
  if (sessions.sessions.length === 0) {
    redirect("/school/sessions?message=Please create a session first");
  }

  return <TabulationPage />;
}
