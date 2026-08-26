import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { listHolidaysService } from "@/server/services/holiday/list-holidays.service";
import { createHolidayService } from "@/server/services/holiday/create-holiday.service";
import { holidayInputSchema } from "@/server/validators/holiday.validator";

export const GET = route(
  withSession(async (req, ctx, { sessionId }) => {
    const holidays = await listHolidaysService(sessionId);
    return ok(holidays, "Holidays fetched successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId }) => {
    const body = await req.json();
    const input = holidayInputSchema.parse(body);
    const holiday = await createHolidayService(sessionId, input);
    return created(holiday, "Holiday created successfully");
  })
);
