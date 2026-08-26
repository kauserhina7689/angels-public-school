import { Types } from "mongoose";
import { HolidayModel } from "@/server/DB/models/holiday";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function deleteHolidayService(sessionId: string, holidayId: string): Promise<void> {
  if (!Types.ObjectId.isValid(holidayId)) {
    throw new AppError("Invalid holiday id", HttpStatus.BAD_REQUEST);
  }

  const deleted = await HolidayModel.findOneAndDelete({ _id: holidayId, session_id: sessionId });
  if (!deleted) {
    throw new AppError("Holiday not found", HttpStatus.NOT_FOUND);
  }
}
