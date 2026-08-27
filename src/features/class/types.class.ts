import { bloodGroups } from "@/lib/utils";

export interface ClassSummary {
  session: string;
  class_name: string;
  category: "PrePrimary" | "Standard";
  _id: string;
  students: string[];
  subjects: { name: string; evaluationType: "number" | "grade"; _id: string }[];
}

export interface PopulatedClassStudent {
  _id: string;
  class_id: string;
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  rollnumber: string;
  bloodGroup: (typeof bloodGroups)[number];
  dob: Date;
  image_url: string;
  image_public_id: string;
}

export interface PopulatedClass {
  session: string;
  class_name: string;
  _id: string;
  students: PopulatedClassStudent[];
}
