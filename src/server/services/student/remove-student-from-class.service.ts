import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { MarksModel } from "@/server/DB/models/marks";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function removeStudentFromClassService({
  studentId,
  classId,
  deleteIfEmptyClass,
}: {
  studentId: string;
  classId: string;
  deleteIfEmptyClass: boolean;
}): Promise<void> {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const studentObjId = new mongoose.Types.ObjectId(studentId);
    const classObjId = new mongoose.Types.ObjectId(classId);

    const student = await StudentModel.findById(studentObjId).session(session);
    if (!student) throw new AppError("Student not found", HttpStatus.NOT_FOUND);

    const cls = await ClassModel.findById(classObjId).session(session);
    if (!cls) throw new AppError("Class not found", HttpStatus.NOT_FOUND);

    const relation = await ClassStudentRelationModel.findOne({
      student_id: studentObjId,
      class_id: classObjId,
    }).session(session);

    if (!relation) {
      throw new AppError("Student is not enrolled in this class", HttpStatus.BAD_REQUEST);
    }

    // Delete junction relation
    await ClassStudentRelationModel.deleteOne({ _id: relation._id }, { session });

    // Clean up marks and attendance in this class
    await MarksModel.deleteMany({ student_id: studentObjId, class_id: classObjId }, { session });
    await AttendanceModel.deleteMany({ student_id: studentObjId, class_id: classObjId }, { session });

    // Check if student has any other active enrollments
    const remainingEnrollments = await ClassStudentRelationModel.countDocuments({
      student_id: studentObjId,
    }).session(session);

    if (remainingEnrollments === 0 && deleteIfEmptyClass) {
      await student.deleteOne({ session });
    }

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
