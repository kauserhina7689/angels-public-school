import { Types } from "mongoose";
import { Session } from "@/server/DB/models/session";
import { CreateSessionInput } from "@/server/validators/session.validator";
import { SessionSummary } from "@/stores/session.store";
import { formatDateLocal } from "@/lib/utils";
import { ensureDefaultTemplatesForSession } from "@/server/services/result-template/resolve-class-template.service";

export async function createSessionService(input: CreateSessionInput): Promise<SessionSummary> {
  const session = await Session.create({
    name: input.name,
    startDate: new Date(input.startDate),
    endDate: new Date(input.endDate),
  });

  await ensureDefaultTemplatesForSession(session._id as Types.ObjectId);

  return {
    _id: (session._id as Types.ObjectId).toString(),
    name: session.name,
    startDate: formatDateLocal(session.startDate),
    endDate: formatDateLocal(session.endDate),
  };
}
