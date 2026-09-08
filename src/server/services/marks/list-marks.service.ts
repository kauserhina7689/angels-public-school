import mongoose from "mongoose";
import { getExamMaxMarks, isExamValidForCategory } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { StudentDocument } from "@/server/DB/models/student";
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
  const cls = await ClassModel.findById(classname).populate("students", "name classes");
  if (!cls) {
    throw new AppError("Class not found. Please check the class ID.", HttpStatus.NOT_FOUND);
  }

  const students = (cls.students as unknown as StudentDocument[]).map(({ classes, name, _id }) => ({
    name,
    rollnumber: classes.find((c) => c.class_id.toString() === classname)!.rollnumber,
    _id: (_id as mongoose.Types.ObjectId).toString(),
  }));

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
    class_id: classname,
    subject_id: subject,
    student_id: { $in: students.map((s) => s._id) },
  });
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
