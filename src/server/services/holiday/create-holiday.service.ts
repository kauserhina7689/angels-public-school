import { Types } from "mongoose";
import { HolidayModel } from "@/server/DB/models/holiday";
import { HolidayInput } from "@/server/validators/holiday.validator";
import { HolidayType } from "@/types/school";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function createHolidayService(sessionId: string, input: HolidayInput): Promise<HolidayType> {
  const holidayDate = new Date(input.date);

  const duplicate = await HolidayModel.findOne({ date: holidayDate, session_id: sessionId });
  if (duplicate) {
    throw new AppError("A holiday already exists for this date", HttpStatus.CONFLICT, [
      { field: "date", message: "A holiday already exists for this date" },
    ]);
  }

  const holiday = await HolidayModel.create({
    title: input.title.trim(),
    date: holidayDate,
    description: input.description?.trim() || "",
    session_id: sessionId,
    duration: input.duration,
  });

  return {
    _id: (holiday._id as Types.ObjectId).toString(),
    date: new Date(holiday.date),
    title: holiday.title,
    description: holiday.description ?? "",
    session_id: sessionId,
    duration: holiday.duration,
  };
}
