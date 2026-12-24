import { Types } from "mongoose";

export interface studentType {
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  rollnumber: number;
  bloodGroup: "A+" | "A−" | "B+" | "B−" | "AB+" | "AB−" | "O+" | "O−";
  dob: Date;
  image_url: string;
  image_public_id: string;
  academicStatus?: "active" | "passed_out" | "left_school";
  exitDetails?: {
    reason?: string;
    date?: Date;
    fromSessionId?: string | Types.ObjectId;
    fromClassId?: string | Types.ObjectId;
  };
}

export interface marksType {
  student_id: Types.ObjectId;
  class_id: Types.ObjectId;
  subject_id: string;
  max: number;
  obtained: number;
  examType: string;
  absent: boolean;
}

export interface asssignmentType {
  class_id: string;
  assignments: {
    title: string;
    description: string;
    subject: string;
    file: { image_public_id: string; image_url: string };
  }[];
  date: Date;
  session_id: string;
}

export type AttendanceStatusType = "present" | "absent" | "leave";

export interface attendanceType {
  student_id: Types.ObjectId;
  class_id: Types.ObjectId;
  date: Date;
  status: AttendanceStatusType;
}
export interface ClassType {
  class_name: string;
  category?: "PrePrimary" | "Standard";
  resultTemplateId?: Types.ObjectId;
  students: Types.ObjectId[];
  session: Types.ObjectId;
  teacherIds?: Types.ObjectId[];
}
export interface HolidayType {
  _id: string;
  date: Date;
  title: string;
  description?: string;
  session_id: string;
  duration: number;
}
export interface announcementsType {
  title: string;
  description: string;
  date: Date;
  attachment?: string;
}

export interface admintype {
  name: string;
  number: number;
}

export class CustomError extends Error {
  title?: string;
  redirectUrl?: string;
  redirectLabel?: string;
  statusCode?: number;
  digest?: string;

  constructor(
    message: string,
    options?: {
      title?: string;
      redirectUrl?: string;
      redirectLabel?: string;
      statusCode?: number;
    },
  ) {
    super(message);
    this.name = "CustomError";
    this.title = options?.title;
    this.redirectUrl = options?.redirectUrl;
    this.redirectLabel = options?.redirectLabel;
    this.statusCode = options?.statusCode;
  }
}

export interface studentResultType {
  name: string;
  motherName: string;
  fatherName: string;
  serialNumber: number;
  _id: string;
  class_name: string;
  rank?: number;

  address: string;
  mobileNumber: number;
  bloodGroup: "A+" | "A−" | "B+" | "B−" | "AB+" | "AB−" | "O+" | "O−";
  dob?: string | Date;
  image_url: string;
  rollnumber: string;

  subjectMarks: Record<
    string,
    {
      subject_name: string;
      evaluationType: "number" | "grade";
      exam: Record<
        string,
        {
          max: number;
          obtained: number;
        }
      >;
    }
  >;
  attendance?: {
    totalWorkingDays: number;
    daysPresent: number;
    percentage: number;
  };
}
