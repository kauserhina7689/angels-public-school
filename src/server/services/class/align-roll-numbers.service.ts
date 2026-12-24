import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AlignRollNumbersInput } from "@/server/validators/roll-number.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface AlignRollNumbersResult {
  classId: string;
  className: string;
  updatedCount: number;
  assignments: Array<{ studentId: string; rollNumber: string }>;
}

export async function alignRollNumbersService(
  sessionId: string,
  input: AlignRollNumbersInput
): Promise<AlignRollNumbersResult> {
  const { classId, assignments } = input;

  const cls = await ClassModel.findById(classId).lean();
  if (!cls) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const classObjId = new mongoose.Types.ObjectId(classId);
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const timestamp = Date.now();

  // Phase 1: Assign temporary unique roll numbers to avoid unique index collisions
  for (let i = 0; i < assignments.length; i++) {
    const item = assignments[i];
    const tempRoll = `__tmp_${timestamp}_${i}_${item.studentId.slice(-6)}`;

    await ClassStudentRelationModel.updateOne(
      {
        student_id: new mongoose.Types.ObjectId(item.studentId),
        class_id: classObjId,
        session_id: sessionObjId,
      },
      {
        $set: { rollnumber: tempRoll },
      }
    );
  }

  // Phase 2: Assign final aligned roll numbers
  for (const item of assignments) {
    await ClassStudentRelationModel.updateOne(
      {
        student_id: new mongoose.Types.ObjectId(item.studentId),
        class_id: classObjId,
        session_id: sessionObjId,
      },
      {
        $set: { rollnumber: item.rollNumber.trim() },
      }
    );
  }

  return {
    classId,
    className: cls.class_name,
    updatedCount: assignments.length,
    assignments,
  };
}
