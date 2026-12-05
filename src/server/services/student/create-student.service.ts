import mongoose from "mongoose";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { hashPassword } from "@/server/utils/password";
import { uploadCloudinary } from "@/lib/cloudinary";
import { StudentInput } from "@/server/validators/student.validator";

export async function createStudentService(
  sessionId: string,
  input: StudentInput,
  file: File
): Promise<void> {
  const { class_id, rollnumber, ...student } = input;

  const { public_id, secure_url } = await uploadCloudinary(file);
  const password = await hashPassword(`${student.adhaarNumber + student.serialNumber}`);

  const newStudent = await StudentModel.create({
    ...student,
    password,
    image_public_id: public_id,
    image_url: secure_url,
    academicStatus: "active",
  });

  await ClassStudentRelationModel.create({
    student_id: newStudent._id,
    class_id: new mongoose.Types.ObjectId(class_id),
    session_id: new mongoose.Types.ObjectId(sessionId),
    rollnumber: rollnumber.toString().trim(),
    enrolledVia: "admission",
  });
}
