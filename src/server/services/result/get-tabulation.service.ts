import mongoose, { Types } from "mongoose";
import { resolveSubjectExamMaxMarks, ResultTemplateDTO } from "@/config/exams.config";
import { studentResultType } from "@/types/school";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { MarksModel } from "@/server/DB/models/marks";
import { StudentDocument } from "@/server/DB/models/student";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { Session } from "@/server/DB/models/session";
import { AppError, HttpStatus } from "@/server/http/errors";
import { resolveClassResultTemplate } from "@/server/services/result-template/resolve-class-template.service";

export interface TabulationResponse {
  template: ResultTemplateDTO;
  sessionName: string;
  students: studentResultType[];
}

export async function getTabulationService(sessionId: string, classId: string): Promise<TabulationResponse> {
  const classObjId = new mongoose.Types.ObjectId(classId);
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  const [cls, session, relations] = await Promise.all([
    ClassModel.findById(classObjId).lean(),
    Session.findById(sessionObjId).select("name").lean<{ name?: string }>(),
    ClassStudentRelationModel.find({
      class_id: classObjId,
      session_id: sessionObjId,
    })
      .populate("student_id")
      .lean(),
  ]);

  if (!cls) {
    throw new AppError(`No class found with id ${classId}`, HttpStatus.NOT_FOUND);
  }

  const template = await resolveClassResultTemplate(cls);
  const templateExamKeys = new Set(template.exams.map((e) => e.key));

  // Filter valid student documents
  const studentList: Array<{ student: StudentDocument; rollnumber: string; optionalSubjects: string[] }> = [];
  for (const rel of relations) {
    const st = rel.student_id as unknown as StudentDocument;
    if (st && st._id) {
      studentList.push({
        student: st,
        rollnumber: rel.rollnumber || "",
        optionalSubjects: rel.optionalSubjects?.map((id) => id.toString()) || [],
      });
    }
  }

  // Sort by roll number if numeric, else by serial number
  studentList.sort((a, b) => {
    const numA = parseInt(a.rollnumber, 10);
    const numB = parseInt(b.rollnumber, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.student.serialNumber - b.student.serialNumber;
  });

  const studentIds = studentList.map((s) => s.student._id);

  // Fetch marks and attendance in parallel with lean projections
  const [allMarks, allAttendance] = await Promise.all([
    MarksModel.find({ class_id: classObjId, student_id: { $in: studentIds } })
      .select("student_id subject_id examType obtained max")
      .lean(),
    AttendanceModel.find({ class_id: classObjId })
      .select("student_id status date")
      .lean(),
  ]);

  const uniqueDates = new Set(allAttendance.map((a) => new Date(a.date).toDateString()));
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

  const students = studentList.map(({ student, rollnumber, optionalSubjects }) => {
    const studentId = (student._id as Types.ObjectId).toString();
    const studentMarks = marksByStudent.get(studentId) ?? [];

    const subjectMarks: studentResultType["subjectMarks"] = {};
    for (const subject of cls.subjects) {
      const subjectId = subject._id!.toString();

      // If the subject is optional, skip it if the student hasn't opted in
      if (subject.isOptional && !optionalSubjects.includes(subjectId)) {
        continue;
      }

      const forSubject = studentMarks.filter((m) => m.subject_id === subjectId);
      const exam: Record<string, { max: number; obtained: number }> = {};
      for (const mark of forSubject) {
        const resolvedMax = templateExamKeys.has(mark.examType)
          ? resolveSubjectExamMaxMarks(template, subject, mark.examType)
          : mark.max;
        exam[mark.examType] = {
          max: resolvedMax,
          obtained: mark.obtained,
        };
      }
      subjectMarks[subjectId] = {
        subject_name: subject.name,
        evaluationType: subject.evaluationType || "number",
        exam,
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

  return {
    template,
    sessionName: session?.name ?? "",
    students,
  };
}
