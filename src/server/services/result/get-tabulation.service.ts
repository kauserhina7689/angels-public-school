import mongoose, { Types } from "mongoose";
import { examMaxMarks } from "@/lib/utils";
import { studentResultType } from "@/types/school";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { StudentDocument } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function getTabulationService(sessionId: string, classId: string): Promise<studentResultType[]> {
  const cls = await ClassModel.findById(classId).populate(
    "students",
    "name motherName fatherName serialNumber address mobileNumber bloodGroup dob image_url rollnumber classes"
  );
  if (!cls) {
    throw new AppError(`No class found with id ${classId}`, HttpStatus.NOT_FOUND);
  }

  const students = cls.students as unknown as StudentDocument[];
  const studentIds = students.map((s) => s._id);

  // Single query for all students/subjects instead of one findOne per (student, subject) pair.
  const allMarks = await MarksModel.find({ class_id: classId, student_id: { $in: studentIds } });

  const marksByStudent = new Map<string, typeof allMarks>();
  for (const mark of allMarks) {
    const key = mark.student_id.toString();
    if (!marksByStudent.has(key)) marksByStudent.set(key, []);
    marksByStudent.get(key)!.push(mark);
  }

  return students.map((student) => {
    const studentId = (student._id as Types.ObjectId).toString();
    const studentMarks = marksByStudent.get(studentId) ?? [];
    const rollnumber =
      student.classes.find((c) => (c.session_id as mongoose.Types.ObjectId).toString() === sessionId)
        ?.rollnumber ?? "";

    const subjectMarks: studentResultType["subjectMarks"] = {};
    for (const subject of cls.subjects) {
      const subjectId = subject._id!.toString();
      const forSubject = studentMarks.filter((m) => m.subject_id === subjectId);
      const exam: Record<string, { max: number; obtained: number }> = {};
      for (const mark of forSubject) {
        exam[mark.examType] = { max: examMaxMarks[mark.examType], obtained: mark.obtained };
      }
      subjectMarks[subjectId] = { subject_name: subject.name, exam };
    }

    return {
      name: student.name,
      motherName: student.motherName,
      fatherName: student.fatherName,
      serialNumber: student.serialNumber,
      _id: studentId,
      class_name: cls.class_name,
      address: student.address,
      mobileNumber: student.mobileNumber,
      bloodGroup: student.bloodGroup,
      dob: student.dob,
      image_url: student.image_url,
      rollnumber,
      subjectMarks,
    };
  });
}
