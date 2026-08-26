import { Types } from "mongoose";
import { HolidayModel } from "@/server/DB/models/holiday";
import { HolidayType } from "@/types/school";

export async function listHolidaysService(sessionId: string): Promise<HolidayType[]> {
  const holidays = await HolidayModel.find({ session_id: sessionId }).sort({ date: 1 }).lean();

  return holidays.map((holiday) => ({
    _id: (holiday._id as Types.ObjectId).toString(),
    date: new Date(holiday.date),
    title: holiday.title,
    description: holiday.description || "",
    session_id: holiday.session_id.toString(),
    duration: holiday.duration,
  }));
}
