import mongoose from "mongoose";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassModel } from "@/server/DB/models/Class";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function deleteResultTemplateService(sessionId: string, templateId: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(templateId)) {
    throw new AppError("Invalid template id.", HttpStatus.BAD_REQUEST);
  }

  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const existing = await ResultTemplateModel.findOne({ _id: templateId, session: sessionObjId }).lean();
  if (!existing) {
    throw new AppError("Result template not found in this session.", HttpStatus.NOT_FOUND);
  }

  const linkedCount = await ClassModel.countDocuments({
    session: sessionObjId,
    resultTemplateId: existing._id,
  });

  if (linkedCount > 0) {
    throw new AppError(
      `Cannot delete "${existing.name}" because ${linkedCount} class(es) are currently using it. Reassign those classes first.`,
      HttpStatus.BAD_REQUEST
    );
  }

  await ResultTemplateModel.deleteOne({ _id: existing._id });
}
