import mongoose from "mongoose";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassModel } from "@/server/DB/models/Class";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface AssignTemplateClassesResult {
  assignedCount: number;
  unassignedCount: number;
}

export async function assignTemplateClassesService(
  sessionId: string,
  templateId: string,
  classIds: string[]
): Promise<AssignTemplateClassesResult> {
  if (!mongoose.Types.ObjectId.isValid(templateId)) {
    throw new AppError("Invalid template id.", HttpStatus.BAD_REQUEST);
  }

  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const template = await ResultTemplateModel.findOne({ _id: templateId, session: sessionObjId }).lean();
  if (!template) {
    throw new AppError("Result template not found in this session.", HttpStatus.NOT_FOUND);
  }

  const targetClassObjIds = classIds.map((id) => new mongoose.Types.ObjectId(id));
  const templateObjId = template._id as mongoose.Types.ObjectId;

  // Assign selected classes to this template
  const assignRes = await ClassModel.updateMany(
    {
      session: sessionObjId,
      _id: { $in: targetClassObjIds },
    },
    { $set: { resultTemplateId: templateObjId } }
  );

  // Unassign classes that previously used this template but are no longer checked
  const fallbackTemplate = await ResultTemplateModel.findOne({
    session: sessionObjId,
    isDefault: true,
    _id: { $ne: templateObjId },
  })
    .select("_id")
    .lean();

  const unassignUpdate = fallbackTemplate
    ? { $set: { resultTemplateId: fallbackTemplate._id as mongoose.Types.ObjectId } }
    : { $unset: { resultTemplateId: "" } };

  const unassignRes = await ClassModel.updateMany(
    {
      session: sessionObjId,
      resultTemplateId: templateObjId,
      _id: { $nin: targetClassObjIds },
    },
    unassignUpdate
  );

  return {
    assignedCount: assignRes.modifiedCount,
    unassignedCount: unassignRes.modifiedCount,
  };
}
