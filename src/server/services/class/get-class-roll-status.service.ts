import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { StudentDocument } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface StudentRollItem {
  _id: string;
  name: string;
  fatherName: string;
  serialNumber: number;
  currentRollNumber: string;
  image_url: string;
}

export interface ClassRollStatusResult {
  classId: string;
  className: string;
  totalStudents: number;
  isContiguous: boolean;
  hasDuplicates: boolean;
  hasGaps: boolean;
  duplicateRolls: string[];
  missingNumbers: number[];
  students: StudentRollItem[];
}

export async function getClassRollStatusService(
  sessionId: string,
  classId: string
): Promise<ClassRollStatusResult> {
  const classObjId = new mongoose.Types.ObjectId(classId);
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  const [cls, relations] = await Promise.all([
    ClassModel.findById(classObjId).lean(),
    ClassStudentRelationModel.find({
      class_id: classObjId,
      session_id: sessionObjId,
    })
      .populate("student_id")
      .lean(),
  ]);

  if (!cls) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const studentList: StudentRollItem[] = [];

  for (const rel of relations) {
    const student = rel.student_id as unknown as StudentDocument;
    if (!student) continue;

    const rawRoll = rel.rollnumber != null ? String(rel.rollnumber).trim() : "";
    studentList.push({
      _id: (student._id as Types.ObjectId).toString(),
      name: student.name,
      fatherName: student.fatherName || "",
      serialNumber: student.serialNumber,
      currentRollNumber: rawRoll || "—",
      image_url: student.image_url || "",
    });
  }

  // Sort naturally by numeric roll number if valid, otherwise by serial number
  studentList.sort((a, b) => {
    const rollA = a.currentRollNumber != null ? String(a.currentRollNumber).trim() : "";
    const rollB = b.currentRollNumber != null ? String(b.currentRollNumber).trim() : "";
    const numA = parseInt(rollA, 10);
    const numB = parseInt(rollB, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.serialNumber - b.serialNumber;
  });

  // Analyze contiguity
  const totalStudents = studentList.length;
  const rollCounts = new Map<string, number>();
  const validNumericRolls: number[] = [];

  for (const s of studentList) {
    const r = s.currentRollNumber != null ? String(s.currentRollNumber).trim() : "—";
    rollCounts.set(r, (rollCounts.get(r) || 0) + 1);

    const parsed = parseInt(r, 10);
    if (!isNaN(parsed) && String(parsed) === r) {
      validNumericRolls.push(parsed);
    }
  }

  const duplicateRolls: string[] = [];
  for (const [r, count] of rollCounts.entries()) {
    if (count > 1) duplicateRolls.push(r);
  }

  const hasDuplicates = duplicateRolls.length > 0;
  const sortedNumeric = [...new Set(validNumericRolls)].sort((a, b) => a - b);

  const missingNumbers: number[] = [];
  let isContiguous = false;
  let hasGaps = false;

  if (totalStudents > 0) {
    const maxRoll = sortedNumeric.length > 0 ? sortedNumeric[sortedNumeric.length - 1] : 0;
    const rollSet = new Set(sortedNumeric);

    for (let i = 1; i <= Math.max(totalStudents, maxRoll); i++) {
      if (!rollSet.has(i)) {
        missingNumbers.push(i);
      }
    }

    hasGaps = missingNumbers.length > 0 || sortedNumeric.length !== totalStudents;
    isContiguous =
      !hasDuplicates &&
      !hasGaps &&
      sortedNumeric.length === totalStudents &&
      sortedNumeric[0] === 1 &&
      sortedNumeric[totalStudents - 1] === totalStudents;
  } else {
    isContiguous = true;
  }

  return {
    classId: cls._id.toString(),
    className: cls.class_name,
    totalStudents,
    isContiguous,
    hasDuplicates,
    hasGaps,
    duplicateRolls,
    missingNumbers,
    students: studentList,
  };
}
