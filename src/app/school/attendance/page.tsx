import AttendancePage from "@/components/school/pages/AttendancePage";
import { requireSessions } from "@/server/guards/require-sessions";

async function AttendancePageServer() {
  await requireSessions();

  return <AttendancePage />;
}

export default AttendancePageServer;
