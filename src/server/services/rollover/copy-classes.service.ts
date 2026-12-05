import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { Session, ISession } from "@/server/DB/models/session";
import { CopyClassesInput } from "@/server/validators/rollover.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface CopyClassesResult {
  createdCount: number;
  skippedCount: number;
  createdClasses: { _id: string; class_name: string; subjectCount: number }[];
  skippedClasses: { _id: string; class_name: string; reason: string }[];
}

export async function copyClassesService(input: CopyClassesInput): Promise<CopyClassesResult> {
  const { sourceSessionId, targetSessionId, classIds } = input;

  if (sourceSessionId === targetSessionId) {
    throw new AppError("Source and target sessions must be different.", HttpStatus.BAD_REQUEST);
  }

  const [sourceSession, targetSession] = await Promise.all([
    Session.findById(sourceSessionId).select("_id name startDate").lean<ISession>(),
    Session.findById(targetSessionId).select("_id name startDate").lean<ISession>(),
  ]);

  if (!sourceSession) {
    throw new AppError("Source academic session not found.", HttpStatus.NOT_FOUND);
  }
  if (!targetSession) {
    throw new AppError("Target academic session not found.", HttpStatus.NOT_FOUND);
  }

  // M1: Validate temporal ordering
  if (new Date(targetSession.startDate) <= new Date(sourceSession.startDate)) {
    throw new AppError(
      `Target session (${targetSession.name}) must start after source session (${sourceSession.name}).`,
      HttpStatus.BAD_REQUEST
    );
  }

  const query: Record<string, unknown> = { session: sourceSessionId };
  if (classIds && classIds.length > 0) {
    query._id = { $in: classIds.map((id) => new mongoose.Types.ObjectId(id)) };
  }

  const [sourceClasses, existingTargetClasses] = await Promise.all([
    ClassModel.find(query).lean(),
    ClassModel.find({ session: targetSessionId }).lean(),
  ]);

  if (!sourceClasses.length) {
    throw new AppError("No classes found in source session to copy.", HttpStatus.NOT_FOUND);
  }

  const existingTargetNames = new Map(
    existingTargetClasses.map((c) => [c.class_name.trim().toLowerCase(), c])
  );

  const createdClasses: CopyClassesResult["createdClasses"] = [];
  const skippedClasses: CopyClassesResult["skippedClasses"] = [];

  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  try {
    for (const srcClass of sourceClasses) {
      const normalizedName = srcClass.class_name.trim().toLowerCase();
      const existing = existingTargetNames.get(normalizedName);

      if (existing) {
        skippedClasses.push({
          _id: existing._id.toString(),
          class_name: srcClass.class_name,
          reason: "Class already exists in target session",
        });
        continue;
      }

      const cleanSubjects = (srcClass.subjects || []).map((sub) => ({
        name: sub.name,
        evaluationType: sub.evaluationType || "number",
      }));

      const [newClass] = await ClassModel.create(
        [
          {
            class_name: srcClass.class_name,
            category: srcClass.category || "Standard",
            session: new mongoose.Types.ObjectId(targetSessionId),
            students: [],
            subjects: cleanSubjects,
          },
        ],
        { session: dbSession }
      );

      createdClasses.push({
        _id: newClass._id.toString(),
        class_name: newClass.class_name,
        subjectCount: cleanSubjects.length,
      });
    }

    await dbSession.commitTransaction();
    dbSession.endSession();
  } catch (error) {
    await dbSession.abortTransaction();
    dbSession.endSession();
    throw error;
  }

  return {
    createdCount: createdClasses.length,
    skippedCount: skippedClasses.length,
    createdClasses,
    skippedClasses,
  };
}
