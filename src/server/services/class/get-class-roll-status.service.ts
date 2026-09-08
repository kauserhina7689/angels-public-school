import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel, StudentDocument } from "@/server/DB/models/student";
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
  const cls = await ClassModel.findById(classId).lean();
  if (!cls) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const students = await StudentModel.find({
    "classes.class_id": new mongoose.Types.ObjectId(classId),
    "classes.session_id": new mongoose.Types.ObjectId(sessionId),
  })
    .select("name fatherName serialNumber image_url classes")
    .lean();

  const studentList: StudentRollItem[] = students.map((st) => {
    const raw = st as unknown as StudentDocument;
    const enrollment = raw.classes?.find(
      (c) =>
        (c.session_id as Types.ObjectId)?.toString() === sessionId &&
        ((c.class_id as unknown as { _id: Types.ObjectId })?._id?.toString() === classId ||
          (c.class_id as Types.ObjectId)?.toString() === classId)
    );

    return {
      _id: (raw._id as Types.ObjectId).toString(),
      name: raw.name,
      fatherName: raw.fatherName || "",
      serialNumber: raw.serialNumber,
      currentRollNumber: enrollment?.rollnumber || "—",
      image_url: raw.image_url || "",
    };
  });

  // Sort naturally by numeric roll number if valid, otherwise by serial number
  studentList.sort((a, b) => {
    const numA = parseInt(a.currentRollNumber, 10);
    const numB = parseInt(b.currentRollNumber, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.serialNumber - b.serialNumber;
  });

  // Analyze contiguity
  const totalStudents = studentList.length;
  const rollCounts = new Map<string, number>();
  const validNumericRolls: number[] = [];

  for (const s of studentList) {
    const r = s.currentRollNumber.trim();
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
    isContiguous = !hasDuplicates && !hasGaps && sortedNumeric.length === totalStudents && sortedNumeric[0] === 1 && sortedNumeric[totalStudents - 1] === totalStudents;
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
