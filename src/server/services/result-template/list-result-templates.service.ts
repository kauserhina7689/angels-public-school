import mongoose from "mongoose";
import { ResultTemplateDTO } from "@/config/exams.config";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassModel } from "@/server/DB/models/Class";
import { toResultTemplateDTO } from "./resolve-class-template.service";

export interface ResultTemplateWithClasses extends ResultTemplateDTO {
  linkedClasses: { _id: string; class_name: string }[];
}

export async function listResultTemplatesService(sessionId: string): Promise<ResultTemplateWithClasses[]> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  const [templates, classes] = await Promise.all([
    ResultTemplateModel.find({ session: sessionObjId })
      .sort({ isDefault: -1, createdAt: 1 })
      .lean(),
    ClassModel.find({ session: sessionObjId })
      .select("_id class_name resultTemplateId category")
      .sort({ class_name: 1 })
      .lean(),
  ]);

  const linkedMap = new Map<string, { _id: string; class_name: string }[]>();
  for (const cls of classes) {
    if (!cls.resultTemplateId) continue;
    const tId = cls.resultTemplateId.toString();
    if (!linkedMap.has(tId)) linkedMap.set(tId, []);
    linkedMap.get(tId)!.push({ _id: cls._id.toString(), class_name: cls.class_name });
  }

  return templates.map((t) => {
    const dto = toResultTemplateDTO(t as unknown as Record<string, unknown> & { _id: mongoose.Types.ObjectId });
    return {
      ...dto,
      linkedClasses: linkedMap.get(dto._id) || [],
    };
  });
}
