import { Types } from "mongoose";
import { Session } from "@/server/DB/models/session";
import { formatDateLocal } from "@/lib/utils";
import { SessionSummary } from "@/stores/session.store";

export async function listSessionsService(): Promise<SessionSummary[]> {
  const sessions = await Session.find()
    .select("name startDate endDate")
    .sort({ startDate: -1 })
    .lean();
  return sessions.map((session) => ({
    _id: (session._id as Types.ObjectId).toString(),
    name: session.name,
    startDate: formatDateLocal(session.startDate),
    endDate: formatDateLocal(session.endDate),
  }));
}
