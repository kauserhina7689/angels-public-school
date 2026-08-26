import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { updateHolidayService } from "@/server/services/holiday/update-holiday.service";
import { deleteHolidayService } from "@/server/services/holiday/delete-holiday.service";
import { holidayInputSchema } from "@/server/validators/holiday.validator";

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withSession<Params>(async (req: NextRequest, { params }, { sessionId }) => {
    const { id } = await params;
    const body = await req.json();
    const input = holidayInputSchema.parse(body);
    const holiday = await updateHolidayService(sessionId, id, input);
    return ok(holiday, "Holiday updated successfully");
  })
);

export const DELETE = route<Params>(
  withSession<Params>(async (req, { params }, { sessionId }) => {
    const { id } = await params;
    await deleteHolidayService(sessionId, id);
    return ok(null, "Holiday deleted successfully");
  })
);
