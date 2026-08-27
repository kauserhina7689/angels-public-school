import { redirect } from "next/navigation";
import { connectDB } from "@/server/DB";
import { listSessionsService } from "@/server/services/session/list-sessions.service";
import { SessionSummary } from "@/stores/session.store";

export async function requireSessions(): Promise<SessionSummary[]> {
  await connectDB();
  const sessions = await listSessionsService();
  if (sessions.length === 0) {
    redirect("/school/sessions?message=Please create a session first");
  }
  return sessions;
}
