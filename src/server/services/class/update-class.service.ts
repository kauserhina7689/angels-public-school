import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassInput } from "@/server/validators/class.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function updateClassService(classId: string, input: ClassInput): Promise<void> {
  const updated = await ClassModel.findByIdAndUpdate(
    classId, 
    { class_name: input.class_name, category: input.category, teacherIds: input.teacherIds }, 
    { new: true }
  );
  if (!updated) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const newSubjects = input.subjects.filter((s) => !mongoose.Types.ObjectId.isValid(s._id));
  const oldSubjects = input.subjects
    .filter((s) => mongoose.Types.ObjectId.isValid(s._id))
    .map((s) => ({ name: s.name, evaluationType: s.evaluationType, isOptional: s.isOptional, _id: new mongoose.Types.ObjectId(s._id) }));

  updated.subjects = oldSubjects as typeof updated.subjects;
  newSubjects.forEach((s) => updated.subjects.push({ name: s.name, evaluationType: s.evaluationType, isOptional: s.isOptional }));

  await updated.save();
}
