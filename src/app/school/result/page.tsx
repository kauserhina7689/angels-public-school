import { requireSessions } from "@/server/guards/require-sessions";
import ResultPage from "@/components/school/pages/Result.page";

export default async function Page() {
  await requireSessions();

  return <ResultPage />;
}
