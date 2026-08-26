import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel } from "@/server/DB/models/student";
import { deleteFromCloudinary, uploadCloudinary } from "@/lib/cloudinary";
import { UpdateStudentInput } from "@/server/validators/student.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { removeStudentFromClassService } from "./remove-student-from-class.service";

export async function updateStudentService(
  studentId: string,
  sessionId: string,
  input: UpdateStudentInput,
  file: File | null
): Promise<void> {
  const { class_id, oldClassId, rollnumber, ...student } = input;
  const {
    address,
    adhaarNumber,
    bloodGroup,
    dob,
    fatherName,
    mobileNumber,
    motherName,
    name,
    serialNumber,
  } = student;

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const existing = await StudentModel.findByIdAndUpdate(
      studentId,
      { address, adhaarNumber, bloodGroup, dob, fatherName, mobileNumber, motherName, name, serialNumber },
      { session, new: true, runValidators: true }
    );
    if (!existing) throw new AppError("Failed to update student", HttpStatus.NOT_FOUND);

    if (file) {
      const { public_id, secure_url } = await uploadCloudinary(file);
      await deleteFromCloudinary(existing.image_public_id);
      existing.image_public_id = public_id;
      existing.image_url = secure_url;
    }

    if (class_id === oldClassId) {
      existing.classes = existing.classes.map((c) =>
        (c.class_id as mongoose.Types.ObjectId).toString() === class_id
          ? { ...c, rollnumber: rollnumber.toString() }
          : c
      );
      await existing.save({ session });
      await session.commitTransaction();
    } else {
      existing.classes.push({
        class_id: new mongoose.Types.ObjectId(class_id),
        session_id: new mongoose.Types.ObjectId(sessionId),
        rollnumber: rollnumber.toString(),
      });

      const newClass = await ClassModel.findById(class_id);
      if (!newClass) throw new AppError("New class does not exist", HttpStatus.NOT_FOUND);

      newClass.students.push(new mongoose.Types.ObjectId(existing._id as mongoose.Types.ObjectId));
      await newClass.save({ session });
      await existing.save({ session });
      await session.commitTransaction();

      await removeStudentFromClassService({
        classId: oldClassId,
        studentId,
        deleteIfEmptyClass: false,
      });
    }
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
