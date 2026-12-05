import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { MarksModel } from "@/server/DB/models/marks";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { deleteFromCloudinary, uploadCloudinary } from "@/lib/cloudinary";
import { UpdateStudentInput } from "@/server/validators/student.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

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
      if (existing.image_public_id) {
        await deleteFromCloudinary(existing.image_public_id);
      }
      existing.image_public_id = public_id;
      existing.image_url = secure_url;
      await existing.save({ session });
    }

    const studentObjId = new mongoose.Types.ObjectId(studentId);
    const sessionObjId = new mongoose.Types.ObjectId(sessionId);
    const classObjId = new mongoose.Types.ObjectId(class_id);

    if (class_id === oldClassId) {
      // Update rollnumber in junction
      await ClassStudentRelationModel.updateOne(
        { student_id: studentObjId, session_id: sessionObjId },
        { $set: { rollnumber: rollnumber.toString().trim(), class_id: classObjId } },
        { session, upsert: true }
      );
    } else {
      const newClass = await ClassModel.findById(class_id).session(session);
      if (!newClass) throw new AppError("New class does not exist", HttpStatus.NOT_FOUND);

      // Update junction record to point to new class
      await ClassStudentRelationModel.findOneAndUpdate(
        { student_id: studentObjId, session_id: sessionObjId },
        {
          $set: {
            class_id: classObjId,
            rollnumber: rollnumber.toString().trim(),
          },
        },
        { session, upsert: true }
      );

      // Remove marks and attendance associated with old class if oldClassId was provided
      if (oldClassId && mongoose.Types.ObjectId.isValid(oldClassId)) {
        const oldClassObjId = new mongoose.Types.ObjectId(oldClassId);
        await MarksModel.deleteMany({ student_id: studentObjId, class_id: oldClassObjId }, { session });
        await AttendanceModel.deleteMany({ student_id: studentObjId, class_id: oldClassObjId }, { session });
      }
    }

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
