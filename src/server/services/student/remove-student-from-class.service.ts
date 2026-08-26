import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel } from "@/server/DB/models/student";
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

    const student = await StudentModel.findById(studentId).session(session);
    if (!student) throw new AppError("Student not found", HttpStatus.NOT_FOUND);

    const cls = await ClassModel.findById(classId).session(session);
    if (!cls) throw new AppError("Class not found", HttpStatus.NOT_FOUND);

    cls.students = cls.students.filter(
      (st) => st.toString() !== (student._id as Types.ObjectId).toString()
    );

    await MarksModel.deleteMany({ student_id: student._id, class_id: cls._id }, { session });
    await AttendanceModel.deleteMany({ student_id: student._id, class_id: cls._id }, { session });

    const isInClass = student.classes.some(
      (c) => c.class_id.toString() === (cls._id as Types.ObjectId).toString()
    );
    if (!isInClass) throw new AppError("Student not in this class", HttpStatus.BAD_REQUEST);

    student.classes = student.classes.filter(
      (c) => c.class_id.toString() !== (cls._id as Types.ObjectId).toString()
    );

    if (student.classes.length === 0 && deleteIfEmptyClass) {
      await student.deleteOne({ session });
    } else {
      await student.save({ session });
    }
    await cls.save({ session });

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
