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
