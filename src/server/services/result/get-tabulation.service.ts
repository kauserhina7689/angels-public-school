import mongoose, { Types } from "mongoose";
import { getExamMaxMarks } from "@/config/exams.config";
import { studentResultType } from "@/types/school";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { StudentDocument } from "@/server/DB/models/student";
import { AttendanceModel } from "@/server/DB/models/attendance";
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

  // Attendance aggregation
  const allAttendance = await AttendanceModel.find({ class_id: classId }).lean();
  const uniqueDates = new Set(allAttendance.map(a => new Date(a.date).toDateString()));
  const totalWorkingDays = uniqueDates.size;
  
  const presentCounts = new Map<string, number>();
  for (const a of allAttendance) {
    if (a.status === "present") {
       const sId = a.student_id.toString();
       presentCounts.set(sId, (presentCounts.get(sId) || 0) + 1);
    }
  }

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
        exam[mark.examType] = { max: getExamMaxMarks(mark.examType, cls.category), obtained: mark.obtained };
      }
      subjectMarks[subjectId] = { 
        subject_name: subject.name, 
        evaluationType: (subject as any).evaluationType || "number", 
        exam 
      };
    }

    const daysPresent = presentCounts.get(studentId) || 0;
    const attendancePercentage = totalWorkingDays > 0 ? (daysPresent / totalWorkingDays) * 100 : 0;
    const attendance = { totalWorkingDays, daysPresent, percentage: attendancePercentage };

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
      attendance,
    };
  });
}
