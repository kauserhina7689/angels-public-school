import mongoose from "mongoose";
import { RolloverJob } from "@/server/DB/models/RolloverJob";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";
import { normalizeRollNumber } from "@/server/validators/rollover.validator";

export async function executeRolloverJobService(jobId: string) {
  const job = await RolloverJob.findById(jobId);
  if (!job || job.status === "COMPLETED") {
    throw new AppError("Invalid or already completed job.", HttpStatus.BAD_REQUEST);
  }

  const drafts = await RolloverStudentDraft.find({ jobId: job._id }).lean();
  if (!drafts || drafts.length === 0) {
    throw new AppError("No student drafts found for this job.", HttpStatus.BAD_REQUEST);
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  const results = {
    promotedCount: 0,
    repeatedCount: 0,
    jumpedCount: 0,
    passedOutCount: 0,
    leftSchoolCount: 0,
    totalProcessed: drafts.length,
  };

  try {
    for (const draft of drafts) {
      if (["promote", "repeat", "jump"].includes(draft.action)) {
        if (!draft.targetClassId) {
          throw new AppError(`Missing target class for student ${draft.studentId}`, HttpStatus.BAD_REQUEST);
        }

        const existingRelation = await ClassStudentRelationModel.findOne({
          student_id: draft.studentId,
          session_id: job.targetSessionId,
        }).session(session);

        if (!existingRelation) {
          await ClassStudentRelationModel.create(
            [
              {
                student_id: draft.studentId,
                class_id: draft.targetClassId,
                session_id: job.targetSessionId,
                rollnumber: normalizeRollNumber(draft.newRollNumber || ""),
                dateOfEnrollment: new Date(),
                remarks: draft.remarks || "",
                status: draft.action,
              },
            ],
            { session }
          );

          if (draft.action === "promote") results.promotedCount++;
          if (draft.action === "repeat") results.repeatedCount++;
          if (draft.action === "jump") results.jumpedCount++;
        }
      } else {
        // passed_out or left_school
        await StudentModel.findByIdAndUpdate(
          draft.studentId,
          { current_status: draft.action },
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
