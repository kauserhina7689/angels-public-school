import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { Session, ISession } from "@/server/DB/models/session";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { PromoteStudentsInput, normalizeRollNumber } from "@/server/validators/rollover.validator";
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
    Session.findById(sourceSessionId).select("_id name startDate").lean<ISession>(),
    Session.findById(targetSessionId).select("_id name startDate").lean<ISession>(),
    ClassModel.findById(sourceClassId).lean(),
  ]);

  if (!sourceSession) throw new AppError("Source session not found.", HttpStatus.NOT_FOUND);
  if (!targetSession) throw new AppError("Target session not found.", HttpStatus.NOT_FOUND);
  if (!sourceClass) throw new AppError("Source class not found.", HttpStatus.NOT_FOUND);

  // M1: Validate temporal order of academic sessions
  if (new Date(targetSession.startDate) <= new Date(sourceSession.startDate)) {
    throw new AppError(
      `Target session (${targetSession.name}) must start after source session (${sourceSession.name}).`,
      HttpStatus.BAD_REQUEST
    );
  }

  // Group items that enroll in target classes
  const enrolledItems = promotions.filter((p) =>
    ["promote", "repeat", "jump"].includes(p.action)
  );

  const targetClassIds = Array.from(
    new Set(enrolledItems.map((p) => p.targetClassId!).filter(Boolean))
  );

  const targetClasses = await ClassModel.find({
    _id: { $in: targetClassIds.map((id) => new mongoose.Types.ObjectId(id)) },
    session: new mongoose.Types.ObjectId(targetSessionId),
  }).lean();

  if (targetClasses.length !== targetClassIds.length) {
    throw new AppError(
      "One or more selected target classes do not exist in the target session.",
      HttpStatus.BAD_REQUEST
    );
  }

  const targetClassMap = new Map(targetClasses.map((c) => [c._id.toString(), c]));

  // C1: Check for roll number collisions with students ALREADY in target classes for this target session (with normalization)
  if (enrolledItems.length > 0) {
    const existingTargetRelations = await ClassStudentRelationModel.find({
      class_id: { $in: targetClassIds.map((id) => new mongoose.Types.ObjectId(id)) },
      session_id: new mongoose.Types.ObjectId(targetSessionId),
    })
      .populate("student_id", "name")
      .lean();

    const batchStudentIds = new Set(enrolledItems.map((e) => e.studentId));

    for (const item of enrolledItems) {
      const clsIdStr = item.targetClassId!;
      const rollStr = item.newRollNumber!.trim();
      const normRoll = normalizeRollNumber(rollStr);

      const collision = existingTargetRelations.find((rel) => {
        const student = rel.student_id as unknown as { _id?: Types.ObjectId; name?: string } | undefined;
        const studentId = student?._id ? student._id.toString() : rel.student_id.toString();
        
        // Skip ALL students being updated in this batch, not just the current item
        if (batchStudentIds.has(studentId)) return false;

        return (
          rel.class_id.toString() === clsIdStr &&
          normalizeRollNumber(rel.rollnumber || "") === normRoll
        );
      });

      if (collision) {
        const clsName = targetClassMap.get(clsIdStr)?.class_name || "Target Class";
        const student = collision.student_id as unknown as { name?: string } | undefined;
        const studentName = student?.name || "another student";
        throw new AppError(
          `Roll number "${rollStr}" in ${clsName} is already occupied by student "${studentName}".`,
          HttpStatus.BAD_REQUEST
        );
      }
    }
  }

  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  let promotedCount = 0;
  let repeatedCount = 0;
  let jumpedCount = 0;
  let passedOutCount = 0;
  let leftSchoolCount = 0;

  try {
    for (const item of promotions) {
      const student = await StudentModel.findById(item.studentId).session(dbSession);
      if (!student) continue;

      const studentObjId = new mongoose.Types.ObjectId(item.studentId);
      const targetSessionObjId = new mongoose.Types.ObjectId(targetSessionId);

      if (["promote", "repeat", "jump"].includes(item.action)) {
        const targetClassObjId = new mongoose.Types.ObjectId(item.targetClassId!);
        const newRoll = item.newRollNumber!.trim();
        const enrolledVia =
          item.action === "promote"
            ? "promotion"
            : (item.action as "repeat" | "jump");

        // C4: Check if student is already enrolled in a DIFFERENT target class in this target session
        const existingTargetRel = await ClassStudentRelationModel.findOne({
          student_id: studentObjId,
          session_id: targetSessionObjId,
        })
          .populate("class_id", "class_name")
          .session(dbSession);

        if (existingTargetRel && existingTargetRel.class_id) {
          const existingClsDoc = existingTargetRel.class_id as unknown as { _id?: Types.ObjectId; class_name?: string };
          const existingClassId = existingClsDoc._id ? existingClsDoc._id.toString() : existingTargetRel.class_id.toString();
          
          if (existingClassId !== item.targetClassId) {
            const existingClassName = existingClsDoc.class_name || "another class";
            const targetClassName = targetClassMap.get(item.targetClassId!)?.class_name || "the target class";
            throw new AppError(
              `Student "${student.name}" is already enrolled in "${existingClassName}" in ${targetSession.name}. Cannot overwrite enrollment to "${targetClassName}".`,
              HttpStatus.BAD_REQUEST
            );
          }
        }

        await ClassStudentRelationModel.findOneAndUpdate(
          {
            student_id: studentObjId,
            session_id: targetSessionObjId,
          },
          {
            $set: {
              class_id: targetClassObjId,
              rollnumber: newRoll,
              enrolledVia,
            },
          },
          { upsert: true, session: dbSession }
        );

        student.academicStatus = "active";
        await student.save({ session: dbSession });

        if (item.action === "promote") promotedCount++;
        else if (item.action === "repeat") repeatedCount++;
        else if (item.action === "jump") jumpedCount++;
      } else if (item.action === "passed_out" || item.action === "left_school") {
        // H4: If student is already enrolled in the target session, prevent contradictory exit action
        const existingTargetRel = await ClassStudentRelationModel.findOne({
          student_id: studentObjId,
          session_id: targetSessionObjId,
        })
          .populate("class_id", "class_name")
          .session(dbSession);

        if (existingTargetRel) {
          const existingClsDoc = existingTargetRel.class_id as unknown as { class_name?: string };
          const enrolledClassName = existingClsDoc?.class_name || "a class";
          throw new AppError(
            `Student "${student.name}" is already actively enrolled in "${enrolledClassName}" in ${targetSession.name}. Remove their enrollment before marking them as passed out / left school.`,
            HttpStatus.BAD_REQUEST
          );
        }

        student.academicStatus = item.action as "passed_out" | "left_school";
        student.exitDetails = {
          reason:
            item.remarks ||
            (item.action === "passed_out"
              ? "Completed academic course"
              : "Withdrawn / TC Issued"),
          date: new Date(),
          fromSessionId: new mongoose.Types.ObjectId(sourceSessionId),
          fromClassId: new mongoose.Types.ObjectId(sourceClassId),
        };

        await student.save({ session: dbSession });

        if (item.action === "passed_out") passedOutCount++;
        else if (item.action === "left_school") leftSchoolCount++;
      }
    }

    await dbSession.commitTransaction();
    dbSession.endSession();
  } catch (error) {
    await dbSession.abortTransaction();
    dbSession.endSession();
    throw error;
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
