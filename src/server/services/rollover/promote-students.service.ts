import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { Session } from "@/server/DB/models/session";
import { StudentModel } from "@/server/DB/models/student";
import { PromoteStudentsInput } from "@/server/validators/rollover.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface PromoteStudentsResult {
  promotedCount: number;
  repeatedCount: number;
  jumpedCount: number;
  passedOutCount: number;
  leftSchoolCount: number;
  totalProcessed: number;
}

export async function promoteStudentsService(input: PromoteStudentsInput): Promise<PromoteStudentsResult> {
  const { sourceSessionId, targetSessionId, sourceClassId, promotions } = input;

  if (sourceSessionId === targetSessionId) {
    throw new AppError("Source and target sessions must be different.", HttpStatus.BAD_REQUEST);
  }

  const [sourceSession, targetSession, sourceClass] = await Promise.all([
    Session.findById(sourceSessionId).lean(),
    Session.findById(targetSessionId).lean(),
    ClassModel.findById(sourceClassId).lean(),
  ]);

  if (!sourceSession) throw new AppError("Source session not found.", HttpStatus.NOT_FOUND);
  if (!targetSession) throw new AppError("Target session not found.", HttpStatus.NOT_FOUND);
  if (!sourceClass) throw new AppError("Source class not found.", HttpStatus.NOT_FOUND);

  // Group items that enroll in target classes
  const enrolledItems = promotions.filter((p) =>
    ["promote", "repeat", "jump"].includes(p.action)
  );

  const targetClassIds = Array.from(
    new Set(enrolledItems.map((p) => p.targetClassId!).filter(Boolean))
  );

  const targetClasses = await ClassModel.find({
    _id: { $in: targetClassIds },
    session: targetSessionId,
  }).lean();

  if (targetClasses.length !== targetClassIds.length) {
    throw new AppError(
      "One or more selected target classes do not exist in the target session.",
      HttpStatus.BAD_REQUEST
    );
  }

  const targetClassMap = new Map(targetClasses.map((c) => [c._id.toString(), c]));

  // Check for roll number collisions with students ALREADY in target classes for this target session
  if (enrolledItems.length > 0) {
    const existingTargetStudents = await StudentModel.find({
      "classes.class_id": { $in: targetClassIds.map((id) => new mongoose.Types.ObjectId(id)) },
      "classes.session_id": new mongoose.Types.ObjectId(targetSessionId),
    }).select("name classes").lean();

    for (const item of enrolledItems) {
      const clsIdStr = item.targetClassId!;
      const rollStr = item.newRollNumber!.trim();

      const collision = existingTargetStudents.find((st) => {
        if (st._id.toString() === item.studentId) return false; // same student re-updating
        return st.classes?.some(
          (c) =>
            c.class_id.toString() === clsIdStr &&
            c.session_id.toString() === targetSessionId &&
            c.rollnumber.trim().toLowerCase() === rollStr.toLowerCase()
        );
      });

      if (collision) {
        const clsName = targetClassMap.get(clsIdStr)?.class_name || "Target Class";
        throw new AppError(
          `Roll number "${rollStr}" in ${clsName} is already occupied by student "${collision.name}".`,
          HttpStatus.BAD_REQUEST
        );
      }
    }
  }

  let promotedCount = 0;
  let repeatedCount = 0;
  let jumpedCount = 0;
  let passedOutCount = 0;
  let leftSchoolCount = 0;

  for (const item of promotions) {
    const student = await StudentModel.findById(item.studentId);
    if (!student) continue;

    if (["promote", "repeat", "jump"].includes(item.action)) {
      const targetClassObjId = new mongoose.Types.ObjectId(item.targetClassId!);
      const targetSessionObjId = new mongoose.Types.ObjectId(targetSessionId);
      const newRoll = item.newRollNumber!.trim();

      // Check if student is already enrolled in the target session
      const existingSessionEnrollmentIndex = student.classes.findIndex(
        (c) => c.session_id.toString() === targetSessionId
      );

      if (existingSessionEnrollmentIndex !== -1) {
        const oldClassId = student.classes[existingSessionEnrollmentIndex].class_id;
        // Remove from old class's students array if different
        if (oldClassId.toString() !== item.targetClassId) {
          await ClassModel.findByIdAndUpdate(oldClassId, {
            $pull: { students: student._id },
          });
        }
        const enrolledVia = item.action === "promote" ? "promotion" : (item.action as "repeat" | "jump");
        student.classes[existingSessionEnrollmentIndex].class_id = targetClassObjId;
        student.classes[existingSessionEnrollmentIndex].rollnumber = newRoll;
        student.classes[existingSessionEnrollmentIndex].enrolledVia = enrolledVia;
      } else {
        const enrolledVia = item.action === "promote" ? "promotion" : (item.action as "repeat" | "jump");
        student.classes.push({
          class_id: targetClassObjId,
          session_id: targetSessionObjId,
          rollnumber: newRoll,
          enrolledVia,
        });
      }

      student.academicStatus = "active";
      await student.save();

      // Ensure student is in target class's students array
      await ClassModel.findByIdAndUpdate(targetClassObjId, {
        $addToSet: { students: student._id },
      });

      if (item.action === "promote") promotedCount++;
      else if (item.action === "repeat") repeatedCount++;
      else if (item.action === "jump") jumpedCount++;
    } else if (item.action === "passed_out" || item.action === "left_school") {
      student.academicStatus = item.action as "passed_out" | "left_school";
      student.exitDetails = {
        reason:
          item.remarks ||
          (item.action === "passed_out" ? "Completed academic course" : "Withdrawn / TC Issued"),
        date: new Date(),
        fromSessionId: new mongoose.Types.ObjectId(sourceSessionId),
        fromClassId: new mongoose.Types.ObjectId(sourceClassId),
      };

      // If they had an enrollment in target session previously, remove it
      const targetSessionIndex = student.classes.findIndex(
        (c) => c.session_id.toString() === targetSessionId
      );
      if (targetSessionIndex !== -1) {
        const removedClassId = student.classes[targetSessionIndex].class_id;
        student.classes.splice(targetSessionIndex, 1);
        await ClassModel.findByIdAndUpdate(removedClassId, {
          $pull: { students: student._id },
        });
      }

      await student.save();

      if (item.action === "passed_out") passedOutCount++;
      else if (item.action === "left_school") leftSchoolCount++;
    }
  }

  return {
    promotedCount,
    repeatedCount,
    jumpedCount,
    passedOutCount,
    leftSchoolCount,
    totalProcessed: promotions.length,
  };
}
