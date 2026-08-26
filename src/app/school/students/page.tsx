import StudentsPage from "@/components/school/pages/studentsPage";
import { getSessions } from "@/server/actions/admin/getdata";
import { redirect } from "next/navigation";

export default async function StudentsPageServer() {
  const sessions = await getSessions();

  if (sessions.sessions.length == 0)
    redirect("/school/sessions?message=Please create a session first");

  return <StudentsPage />;
}
