import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { HolidayType } from "@/types/school";
import { HolidayFormData } from "./schema.holiday";

export async function listHolidays(): Promise<ApiSuccess<HolidayType[]>> {
  return api.get("/holidays");
}

export async function createHoliday(
  data: Omit<HolidayFormData, "_id">
): Promise<ApiSuccess<HolidayType>> {
  return api.post("/holidays", data);
}

export async function updateHoliday(
  id: string,
  data: Omit<HolidayFormData, "_id">
): Promise<ApiSuccess<HolidayType>> {
  return api.patch(`/holidays/${id}`, data);
}

export async function deleteHoliday(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/holidays/${id}`);
}

export async function markSundays(): Promise<ApiSuccess<{ count: number }>> {
  return api.post("/holidays/sundays");
}
