import { Session } from "@/server/DB/models/session";
import { UpdateSessionInput } from "@/server/validators/session.validator";
import { SessionSummary } from "@/stores/session.store";
import { formatDateLocal } from "@/lib/utils";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function updateSessionService(id: string, input: UpdateSessionInput): Promise<SessionSummary> {
  const session = await Session.findByIdAndUpdate(
    id,
    {
      name: input.name,
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate),
    },
    { new: true, runValidators: true }
  );

  if (!session) {
    throw new AppError("Session not found", HttpStatus.NOT_FOUND);
  }

  return {
    _id: id,
    name: session.name,
    startDate: formatDateLocal(session.startDate),
    endDate: formatDateLocal(session.endDate),
  };
}
