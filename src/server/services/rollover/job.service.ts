import mongoose from "mongoose";
import { RolloverJob } from "@/server/DB/models/RolloverJob";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { Session, ISession } from "@/server/DB/models/session";
import { AppError, HttpStatus } from "@/server/http/errors";
import { getRolloverPreviewService } from "./get-rollover-preview.service";

export async function getActiveRolloverJobService() {
  const job = await RolloverJob.findOne({ status: { $ne: "COMPLETED" } })
    .populate("sourceSessionId", "name")
    .populate("targetSessionId", "name")
    .lean();

  if (!job) return null;

  return job;
}

export async function startRolloverJobService(
  sourceSessionId: string,
  targetSessionId: string,
  userId: string
) {
  if (sourceSessionId === targetSessionId) {
    throw new AppError("Source and target sessions must be different.", HttpStatus.BAD_REQUEST);
  }

  if (
    !mongoose.Types.ObjectId.isValid(sourceSessionId) ||
    !mongoose.Types.ObjectId.isValid(targetSessionId)
  ) {
    throw new AppError("Invalid session id.", HttpStatus.BAD_REQUEST);
  }

  const [sourceSession, targetSession, existing] = await Promise.all([
    Session.findById(sourceSessionId).select("_id name startDate").lean<ISession>(),
    Session.findById(targetSessionId).select("_id name startDate").lean<ISession>(),
    RolloverJob.findOne({ status: { $ne: "COMPLETED" } }),
  ]);

  if (!sourceSession) {
    throw new AppError("Source academic session not found.", HttpStatus.NOT_FOUND);
  }
  if (!targetSession) {
    throw new AppError("Target academic session not found.", HttpStatus.NOT_FOUND);
  }
  if (new Date(targetSession.startDate) <= new Date(sourceSession.startDate)) {
    throw new AppError(
      `Target session (${targetSession.name}) must start after source session (${sourceSession.name}).`,
      HttpStatus.BAD_REQUEST
    );
  }
  if (existing) {
    throw new AppError(
      "A rollover job is already in progress. Please complete or cancel it first.",
      HttpStatus.BAD_REQUEST
    );
  }

  // Generate suggested mappings once
  const preview = await getRolloverPreviewService(sourceSessionId, targetSessionId);

  const classMappings = preview.classes.map((c) => ({
    sourceClassId: new mongoose.Types.ObjectId(c.sourceClassId),
    targetClassId:
      c.suggestedNextClassId || c.existingTargetClassId
        ? new mongoose.Types.ObjectId(c.suggestedNextClassId || c.existingTargetClassId)
        : null,
    action: "mapped" as const,
  }));

  const job = await RolloverJob.create({
    sourceSessionId: new mongoose.Types.ObjectId(sourceSessionId),
    targetSessionId: new mongoose.Types.ObjectId(targetSessionId),
    startedBy: new mongoose.Types.ObjectId(userId),
    status: "SETUP",
    classMappings,
  });

  return job;
}

export async function updateRolloverJobStatusService(
  jobId: string,
  status: "SETUP" | "CLASSES_COPIED" | "STUDENTS_MAPPED"
) {
  const updateFields: Record<string, unknown> = { status };

  const currentJob = await RolloverJob.findById(jobId);
  if (!currentJob || currentJob.status === "COMPLETED") {
    throw new AppError("Active rollover job not found.", HttpStatus.NOT_FOUND);
  }

  // If classes were copied, refresh class mappings based on newly created target classes
  if (status === "CLASSES_COPIED") {
    try {
      const preview = await getRolloverPreviewService(
        currentJob.sourceSessionId.toString(),
        currentJob.targetSessionId.toString()
      );
      updateFields.classMappings = preview.classes.map((c) => ({
        sourceClassId: new mongoose.Types.ObjectId(c.sourceClassId),
        targetClassId:
          c.suggestedNextClassId || c.existingTargetClassId
            ? new mongoose.Types.ObjectId(c.suggestedNextClassId || c.existingTargetClassId)
            : null,
        action: "mapped" as const,
      }));
    } catch (e) {
      console.warn("Failed to refresh classMappings on CLASSES_COPIED:", e);
    }
  }

  const job = await RolloverJob.findOneAndUpdate(
    { _id: jobId, status: { $ne: "COMPLETED" } },
    { $set: updateFields },
    { new: true }
  );
  if (!job) {
    throw new AppError("Active rollover job not found.", HttpStatus.NOT_FOUND);
  }
  return job;
}

export async function updateRolloverClassMappingService(
  jobId: string,
  sourceClassId: string,
  targetClassId: string | null
) {
  const job = await RolloverJob.findById(jobId);
  if (!job || job.status === "COMPLETED") {
    throw new AppError("Active rollover job not found.", HttpStatus.NOT_FOUND);
  }

  const existingIdx = job.classMappings.findIndex(
    (m) => m.sourceClassId.toString() === sourceClassId
  );

  const targetObjId = targetClassId ? new mongoose.Types.ObjectId(targetClassId) : null;

  if (existingIdx !== -1) {
    job.classMappings[existingIdx].targetClassId = targetObjId;
  } else {
    job.classMappings.push({
      sourceClassId: new mongoose.Types.ObjectId(sourceClassId),
      targetClassId: targetObjId,
      action: "mapped",
    });
  }

  await job.save();
  return job;
}

export async function cancelRolloverJobService(jobId: string) {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    await RolloverJob.findByIdAndDelete(jobId).session(session);
    await RolloverStudentDraft.deleteMany({ jobId }).session(session);
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
  return { success: true };
}
