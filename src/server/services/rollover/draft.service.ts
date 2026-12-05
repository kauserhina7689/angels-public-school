/* eslint-disable */
// @ts-nocheck
import mongoose from "mongoose";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { AppError, HttpStatus } from "@/server/http/errors";
import { RolloverJob } from "@/server/DB/models/RolloverJob";

export async function getRolloverDraftsForClassService(jobId: string, sourceClassId: string) {
  const drafts = await RolloverStudentDraft.find({
    jobId: new mongoose.Types.ObjectId(jobId),
    sourceClassId: new mongoose.Types.ObjectId(sourceClassId),
  }).lean();
  return drafts;
}

export async function getAllRolloverDraftsForJobService(jobId: string) {
  const drafts = await RolloverStudentDraft.find({
    jobId: new mongoose.Types.ObjectId(jobId),
  }).lean();
  return drafts;
}

export async function saveRolloverDraftsForClassService(
  jobId: string,
  sourceClassId: string,
  drafts: any[]
) {
  const job = await RolloverJob.findById(jobId);
  if (!job || job.status === "COMPLETED") {
    throw new AppError("Invalid or completed job.", HttpStatus.BAD_REQUEST);
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // We can either update or replace. Easiest is to delete existing for this class and insert new.
    await RolloverStudentDraft.deleteMany({
      jobId: new mongoose.Types.ObjectId(jobId),
      sourceClassId: new mongoose.Types.ObjectId(sourceClassId),
    }).session(session);

    if (drafts.length > 0) {
      const docs = drafts.map((d) => ({
        ...d,
        jobId: new mongoose.Types.ObjectId(jobId),
        sourceClassId: new mongoose.Types.ObjectId(sourceClassId),
        studentId: new mongoose.Types.ObjectId(d.studentId),
        targetClassId: d.targetClassId ? new mongoose.Types.ObjectId(d.targetClassId) : null,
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
