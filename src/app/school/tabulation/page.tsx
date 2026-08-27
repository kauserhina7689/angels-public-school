import { requireSessions } from "@/server/guards/require-sessions";
import TabulationPage from "@/components/school/pages/Tabulation.page";

export default async function Page() {
  await requireSessions();

  return <TabulationPage />;
}
