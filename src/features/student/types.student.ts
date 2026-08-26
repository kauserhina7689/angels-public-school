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
