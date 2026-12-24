import mongoose, { Types } from "mongoose";
import { RolloverJob } from "@/server/DB/models/RolloverJob";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { StudentModel } from "@/server/DB/models/student";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel, EnrollmentType } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";
import { normalizeRollNumber } from "@/server/validators/rollover.validator";

export interface ExecuteRolloverJobResult {
  promotedCount: number;
  repeatedCount: number;
  jumpedCount: number;
  passedOutCount: number;
  leftSchoolCount: number;
  skippedAlreadyEnrolledCount: number;
  totalProcessed: number;
}

export async function executeRolloverJobService(jobId: string): Promise<ExecuteRolloverJobResult> {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new AppError("Invalid rollover job id.", HttpStatus.BAD_REQUEST);
  }

  const job = await RolloverJob.findById(jobId);
  if (!job || job.status === "COMPLETED") {
    throw new AppError("Invalid or already completed job.", HttpStatus.BAD_REQUEST);
  }

  const drafts = await RolloverStudentDraft.find({ jobId: job._id }).lean();
  if (!drafts || drafts.length === 0) {
    throw new AppError("No student drafts found for this job.", HttpStatus.BAD_REQUEST);
  }

  // Pre-commit validation: missing targets, missing rolls, and roll collisions
  const enrollingDrafts = drafts.filter((d) => ["promote", "repeat", "jump"].includes(d.action));
  const targetClassIds = Array.from(
    new Set(enrollingDrafts.map((d) => d.targetClassId?.toString()).filter((id): id is string => Boolean(id)))
  );

  const targetClasses = targetClassIds.length
    ? await ClassModel.find({
        _id: { $in: targetClassIds.map((id) => new Types.ObjectId(id)) },
        session: job.targetSessionId,
      })
        .select("_id class_name")
        .lean<{ _id: Types.ObjectId; class_name: string }[]>()
    : [];

  const targetClassNameMap = new Map(targetClasses.map((c) => [c._id.toString(), c.class_name]));

  // Validate required targetClassId & newRollNumber
  const draftRollOwners = new Map<string, string>();
  const batchStudentIds = new Set(enrollingDrafts.map((d) => d.studentId.toString()));

  for (const draft of enrollingDrafts) {
    if (!draft.targetClassId) {
      throw new AppError(
        `Missing target class for student ${draft.studentId.toString()}.`,
        HttpStatus.BAD_REQUEST
      );
    }
    const targetIdStr = draft.targetClassId.toString();
    const className = targetClassNameMap.get(targetIdStr);
    if (!className) {
      throw new AppError(
        "One or more target classes do not exist in the target session.",
        HttpStatus.BAD_REQUEST
      );
    }

    const rollRaw = (draft.newRollNumber || "").trim();
    if (!rollRaw) {
      throw new AppError(
        `Missing new roll number for a student assigned to "${className}".`,
        HttpStatus.BAD_REQUEST
      );
    }

    const key = `${targetIdStr}::${normalizeRollNumber(rollRaw)}`;
    if (draftRollOwners.has(key)) {
      throw new AppError(
        `Duplicate roll number "${rollRaw}" detected in target class "${className}".`,
        HttpStatus.BAD_REQUEST
      );
    }
    draftRollOwners.set(key, draft.studentId.toString());
  }

  // Validate against already-enrolled students in target session (excluding students in this batch)
  if (targetClassIds.length > 0) {
    const existingRelations = await ClassStudentRelationModel.find({
      session_id: job.targetSessionId,
      class_id: { $in: targetClassIds.map((id) => new Types.ObjectId(id)) },
    })
      .populate("student_id", "name")
      .lean();

    for (const rel of existingRelations) {
      const st = rel.student_id as unknown as { _id?: Types.ObjectId; name?: string } | undefined;
      const stIdStr = st?._id ? st._id.toString() : rel.student_id.toString();
      if (batchStudentIds.has(stIdStr)) continue;

      const clsIdStr = rel.class_id.toString();
      const key = `${clsIdStr}::${normalizeRollNumber(rel.rollnumber || "")}`;
      if (draftRollOwners.has(key)) {
        const className = targetClassNameMap.get(clsIdStr) || "Target Class";
        const occupantName = st?.name || "another student";
        throw new AppError(
          `Roll number "${rel.rollnumber}" in "${className}" is already occupied by "${occupantName}".`,
          HttpStatus.BAD_REQUEST
        );
      }
    }
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  const results: ExecuteRolloverJobResult = {
    promotedCount: 0,
    repeatedCount: 0,
    jumpedCount: 0,
    passedOutCount: 0,
    leftSchoolCount: 0,
    skippedAlreadyEnrolledCount: 0,
    totalProcessed: drafts.length,
  };

  try {
    for (const draft of drafts) {
      if (["promote", "repeat", "jump"].includes(draft.action)) {
        const existingRelation = await ClassStudentRelationModel.findOne({
          student_id: draft.studentId,
          session_id: job.targetSessionId,
        }).session(session);

        if (existingRelation) {
          results.skippedAlreadyEnrolledCount++;
          continue;
        }

        const enrolledVia: EnrollmentType =
          draft.action === "promote" ? "promotion" : (draft.action as "repeat" | "jump");

        await ClassStudentRelationModel.create(
          [
            {
              student_id: draft.studentId,
              class_id: draft.targetClassId!,
              session_id: job.targetSessionId,
              rollnumber: (draft.newRollNumber || "").trim(),
              enrolledVia,
            },
          ],
          { session }
        );

        await StudentModel.findByIdAndUpdate(
          draft.studentId,
          { $set: { academicStatus: "active" } },
          { session }
        );

        if (draft.action === "promote") results.promotedCount++;
        if (draft.action === "repeat") results.repeatedCount++;
        if (draft.action === "jump") results.jumpedCount++;
      } else {
        // passed_out or left_school (skip if already enrolled in target session)
        const existingTargetRel = await ClassStudentRelationModel.findOne({
          student_id: draft.studentId,
          session_id: job.targetSessionId,
        }).session(session);

        if (existingTargetRel) {
          results.skippedAlreadyEnrolledCount++;
          continue;
        }

        await StudentModel.findByIdAndUpdate(
          draft.studentId,
          {
            $set: {
              academicStatus: draft.action,
              exitDetails: {
                reason:
                  draft.remarks ||
                  (draft.action === "passed_out"
                    ? "Completed academic course"
                    : "Withdrawn / TC Issued"),
                date: new Date(),
                fromSessionId: job.sourceSessionId,
                fromClassId: draft.sourceClassId,
              },
            },
          },
          { session }
        );

        if (draft.action === "passed_out") results.passedOutCount++;
        if (draft.action === "left_school") results.leftSchoolCount++;
      }
    }

    job.status = "COMPLETED";
    await job.save({ session });

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }

  return results;
}
