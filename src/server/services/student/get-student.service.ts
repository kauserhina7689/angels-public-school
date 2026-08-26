import { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { Session } from "@/server/DB/models/session";
import { PopulatedStudent, StudentModel } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export type StudentProfile = Omit<PopulatedStudent, "_id"> & { _id: string };

export async function getStudentService(id: string): Promise<StudentProfile> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid student id", HttpStatus.BAD_REQUEST);
  }

  await ClassModel.init();
  await Session.init();

  const student = await StudentModel.findById(id, "-__v -createdAt -updatedAt -classes._id")
    .populate({ path: "classes.session_id", select: "name -_id" })
    .populate({ path: "classes.class_id", select: "class_name -_id" })
    .lean<PopulatedStudent>();

  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  return { ...student, _id: (student._id as Types.ObjectId).toString() };
}
