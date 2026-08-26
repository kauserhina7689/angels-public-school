import AttendancePage from "@/components/school/pages/AttendancePage";
import { getSessions } from "@/server/actions/admin/getdata";
import { redirect } from "next/navigation";

async function AttendancePageServer() {
  const sessions = await getSessions();

  if (sessions.sessions.length == 0)
    redirect("/school/sessions?message=Please create a session first");

  return <AttendancePage />;
}

export default AttendancePageServer;
