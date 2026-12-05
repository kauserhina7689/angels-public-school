import mongoose from "mongoose";
import { getExamMaxMarks, isExamValidForCategory } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { MarksModel } from "@/server/DB/models/marks";
import { ListMarksQuery } from "@/server/validators/marks.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface MarkRow {
  student_id: string;
  name: string;
  rollNumber: string;
  obtained: number;
  max: number;
  absent: boolean;
}

export async function listMarksService({ classname, subject, exam }: ListMarksQuery): Promise<MarkRow[]> {
  const classObjId = new mongoose.Types.ObjectId(classname);

  const [cls, relations] = await Promise.all([
    ClassModel.findById(classObjId).lean(),
    ClassStudentRelationModel.find({ class_id: classObjId })
      .populate("student_id", "name serialNumber")
      .lean(),
  ]);

  if (!cls) {
    throw new AppError("Class not found. Please check the class ID.", HttpStatus.NOT_FOUND);
  }

  const students = relations
    .filter((rel) => {
      const st = rel.student_id as unknown as { _id?: mongoose.Types.ObjectId; name?: string; serialNumber?: number } | undefined;
      return Boolean(st && st._id);
    })
    .map((rel) => {
      const st = rel.student_id as unknown as { _id: mongoose.Types.ObjectId; name?: string; serialNumber?: number };
      return {
        name: st.name || "Student",
        rollnumber: rel.rollnumber || "—",
        serialNumber: st.serialNumber || 0,
        _id: st._id.toString(),
      };
    });

  // Sort naturally by numeric roll number or serial number
  students.sort((a, b) => {
    const numA = parseInt(a.rollnumber, 10);
    const numB = parseInt(b.rollnumber, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.serialNumber - b.serialNumber;
  });

  if (!students.length) {
    throw new AppError("No students found for the selected class.", HttpStatus.NOT_FOUND);
  }

  if (!isExamValidForCategory(exam, cls.category)) {
    throw new AppError(
      `Exam "${exam}" is not valid for class category "${cls.category}".`,
      HttpStatus.BAD_REQUEST,
      [{ field: "exam", message: `Not a valid exam for this class's category.` }]
    );
  }

  const max = getExamMaxMarks(exam, cls.category);

  const existingMarks = await MarksModel.find({
    examType: exam,
    class_id: classObjId,
    subject_id: subject,
    student_id: { $in: students.map((s) => new mongoose.Types.ObjectId(s._id)) },
  })
    .select("student_id obtained max absent")
    .lean();
  const byStudent = new Map(existingMarks.map((m) => [m.student_id.toString(), m]));

  return students.map((student) => {
    const existing = byStudent.get(student._id);
    return existing
      ? {
          student_id: student._id,
          name: student.name,
          rollNumber: student.rollnumber,
          obtained: existing.obtained,
          max: existing.max,
          absent: existing.absent,
        }
      : {
          student_id: student._id,
          name: student.name,
          rollNumber: student.rollnumber,
          obtained: 0,
          max,
          absent: false,
        };
  });
}
