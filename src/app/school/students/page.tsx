import StudentsPage from "@/components/school/pages/studentsPage";
import { requireSessions } from "@/server/guards/require-sessions";

export default async function StudentsPageServer() {
  await requireSessions();

  return <StudentsPage />;
}
