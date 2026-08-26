import { HolidayModel } from "@/server/DB/models/holiday";
import { HolidayInput } from "@/server/validators/holiday.validator";
import { HolidayType } from "@/types/school";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function updateHolidayService(
  sessionId: string,
  holidayId: string,
  input: HolidayInput
): Promise<HolidayType> {
  const holidayDate = new Date(input.date);

  const existing = await HolidayModel.findOne({ _id: holidayId, session_id: sessionId });
  if (!existing) {
    throw new AppError("Holiday not found", HttpStatus.NOT_FOUND);
  }

  const duplicate = await HolidayModel.findOne({
    date: holidayDate,
    session_id: sessionId,
    _id: { $ne: holidayId },
  });
  if (duplicate) {
    throw new AppError("A holiday already exists for this date", HttpStatus.CONFLICT, [
      { field: "date", message: "A holiday already exists for this date" },
    ]);
  }

  existing.title = input.title.trim();
  existing.date = holidayDate;
  existing.description = input.description?.trim() || "";
  existing.duration = input.duration;
  await existing.save();

  return {
    _id: holidayId,
    date: new Date(existing.date),
    title: existing.title,
    description: existing.description ?? "",
    session_id: sessionId,
    duration: existing.duration,
  };
}
