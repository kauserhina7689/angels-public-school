import { Session } from "@/server/DB/models/session";
import { HolidayModel } from "@/server/DB/models/holiday";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function markSundaysService(sessionId: string): Promise<{ count: number }> {
  await HolidayModel.init();

  const currentSession = await Session.findById(sessionId);
  if (!currentSession) {
    throw new AppError("Academic session not found", HttpStatus.NOT_FOUND);
  }

  const startDate = new Date(currentSession.startDate);
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(currentSession.endDate);
  endDate.setHours(0, 0, 0, 0);

  // Find all existing holidays for this session to avoid duplicates
  const existingHolidays = await HolidayModel.find({ session_id: sessionId }).select("date").lean();
  const existingDateTimestamps = new Set(
    existingHolidays.map((h) => {
      const d = new Date(h.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  const current = new Date(startDate);
  // Advance to first Sunday
  while (current.getDay() !== 0 && current <= endDate) {
    current.setDate(current.getDate() + 1);
  }

  const sundaysToInsert: Array<{
    date: Date;
    title: string;
    description: string;
    duration: number;
    session_id: string;
  }> = [];

  while (current <= endDate) {
    if (!existingDateTimestamps.has(current.getTime())) {
      sundaysToInsert.push({
        date: new Date(current),
        title: "Sunday",
        description: "Weekly Holiday",
        duration: 1,
        session_id: sessionId,
      });
    }
    current.setDate(current.getDate() + 7);
  }

  if (sundaysToInsert.length > 0) {
    await HolidayModel.insertMany(sundaysToInsert, { ordered: false });
  }

  return { count: sundaysToInsert.length };
}
