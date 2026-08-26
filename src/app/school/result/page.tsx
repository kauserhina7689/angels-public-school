import { redirect } from "next/navigation";
import { getSessions } from "@/server/actions/admin/getdata";
import ResultPage from "@/components/school/pages/Result.page";

export default async function Page() {
  const sessions = await getSessions();
  if (sessions.sessions.length === 0) {
    redirect("/school/sessions");
  }

  return <ResultPage />;
}
