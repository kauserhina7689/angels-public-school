import mongoose from "mongoose";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { RolloverJob } from "@/server/DB/models/RolloverJob";
import { AppError, HttpStatus } from "@/server/http/errors";
import { PromotionAction } from "@/server/validators/rollover.validator";

export interface RolloverDraftInput {
  studentId: string;
  targetClassId?: string | null;
  action: PromotionAction;
  newRollNumber?: string;
  remarks?: string;
}

export async function getRolloverDraftsForClassService(jobId: string, sourceClassId: string) {
  return RolloverStudentDraft.find({
    jobId: new mongoose.Types.ObjectId(jobId),
    sourceClassId: new mongoose.Types.ObjectId(sourceClassId),
  }).lean();
}

export async function getAllRolloverDraftsForJobService(jobId: string) {
  return RolloverStudentDraft.find({
    jobId: new mongoose.Types.ObjectId(jobId),
  }).lean();
}

export async function saveRolloverDraftsForClassService(
  jobId: string,
  sourceClassId: string,
  drafts: RolloverDraftInput[]
) {
  const job = await RolloverJob.findById(jobId);
  if (!job || job.status === "COMPLETED") {
    throw new AppError("Invalid or completed job.", HttpStatus.BAD_REQUEST);
  }

  const jobObjId = new mongoose.Types.ObjectId(jobId);
  const sourceClassObjId = new mongoose.Types.ObjectId(sourceClassId);

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    await RolloverStudentDraft.deleteMany({
      jobId: jobObjId,
      sourceClassId: sourceClassObjId,
    }).session(session);

    if (drafts.length > 0) {
      const docs = drafts.map((d) => ({
        jobId: jobObjId,
        sourceClassId: sourceClassObjId,
        studentId: new mongoose.Types.ObjectId(d.studentId),
        targetClassId:
          d.targetClassId && mongoose.Types.ObjectId.isValid(d.targetClassId)
            ? new mongoose.Types.ObjectId(d.targetClassId)
            : null,
        action: d.action,
        newRollNumber: (d.newRollNumber || "").trim(),
        remarks: (d.remarks || "").trim(),
      }));
      await RolloverStudentDraft.insertMany(docs, { session });
    }

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
  return { success: true };
}
