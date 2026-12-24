import { studentType } from "@/types/school";

export interface StudentProfile extends Omit<studentType, "dob"> {
  _id: string;
  password: string;
  dob: string;
  classes: {
    class_id: { class_name: string };
    session_id: { name: string };
    rollnumber: string;
  }[];
}

export type StudentEditTarget = studentType & { class_id: string; _id: string };

export interface StudentDirectoryItem {
  _id: string;
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  bloodGroup: studentType["bloodGroup"];
  dob: Date;
  image_url: string;
  image_public_id: string;
  class_id: string;
  class_name: string;
  rollnumber: string;
  isEnrolledInCurrentSession: boolean;
}

export interface ListStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  classId?: string;
  bloodGroup?: string;
  academicStatus?: string;
  sortBy?: "roll" | "name" | "serial";
  sortOrder?: "asc" | "desc";
}

export interface ListStudentsResponse {
  students: StudentDirectoryItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

export interface StudentSearchResult {
  _id: string;
  name: string;
  rollnumber: string;
  class_id: string;
  class_name: string;
  serialNumber: number;
  fatherName: string;
  mobileNumber: number;
  image_url?: string;
}
