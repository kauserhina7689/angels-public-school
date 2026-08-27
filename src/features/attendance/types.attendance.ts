export type AttendanceStatus = "present" | "absent" | "leave";

export interface AttendanceRecord {
  _id?: string;
  class_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
}

export interface AttendanceEntry {
  student_id: string;
  class_id: string;
  date?: string;
  status?: AttendanceStatus;
}

export interface MarkAttendanceItem {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
}
