import { HolidayType } from "@/types/school";

export function formatDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSundayDate(date: Date): boolean {
  return date.getDay() === 0;
}

export function getHolidayForDate(date: Date, holidays: HolidayType[]): HolidayType | null {
  const checkTime = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  for (const h of holidays) {
    const startDate = new Date(h.date);
    const startMidnight = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
    const duration = h.duration && h.duration > 0 ? h.duration : 1;
    const endMidnight = startMidnight + (duration - 1) * 86400000;

    if (checkTime >= startMidnight && checkTime <= endMidnight) {
      return h;
    }
  }

  return null;
}

export function getDaysInMonthArray(year: number, monthIndex: number): Date[] {
  const days: Date[] = [];
  const date = new Date(year, monthIndex, 1);
  while (date.getMonth() === monthIndex) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}

export function isDateInSession(date: Date, startDate?: string, endDate?: string): boolean {
  if (!startDate || !endDate) return true;
  const checkTime = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  const start = new Date(startDate);
  const startMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();

  const end = new Date(endDate);
  const endMidnight = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();

  return checkTime >= startMidnight && checkTime <= endMidnight;
}
