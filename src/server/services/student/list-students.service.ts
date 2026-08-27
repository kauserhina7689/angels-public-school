import mongoose from "mongoose";
import { StudentModel, StudentDocument } from "@/server/DB/models/student";
import { studentType } from "@/types/school";

export interface StudentListItem {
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

export async function listStudentsService(sessionId: string): Promise<StudentListItem[]> {
  await StudentModel.init();

  const students = await StudentModel.find()
    .select("-password -__v")
    .populate({
      path: "classes.class_id",
      select: "_id class_name session",
    })
    .sort({ serialNumber: 1 })
    .lean();

  return students.map((student) => {
    const rawStu = student as unknown as StudentDocument;
    const sessionEnrollment = rawStu.classes?.find(
      (c) => (c.session_id as mongoose.Types.ObjectId)?.toString() === sessionId
    );

    const populatedClass = sessionEnrollment?.class_id as unknown as {
      _id: mongoose.Types.ObjectId;
      class_name: string;
    } | undefined;

    return {
      _id: (rawStu._id as mongoose.Types.ObjectId).toString(),
      name: rawStu.name,
      fatherName: rawStu.fatherName || "",
      motherName: rawStu.motherName || "",
      address: rawStu.address || "",
      mobileNumber: rawStu.mobileNumber,
      adhaarNumber: rawStu.adhaarNumber,
      serialNumber: rawStu.serialNumber,
      bloodGroup: rawStu.bloodGroup,
      dob: rawStu.dob,
      image_url: rawStu.image_url || "",
      image_public_id: rawStu.image_public_id || "",
      class_id: populatedClass?._id ? populatedClass._id.toString() : "",
      class_name: populatedClass?.class_name || "Unassigned",
      rollnumber: sessionEnrollment?.rollnumber || "—",
      isEnrolledInCurrentSession: !!sessionEnrollment,
    };
  });
}
