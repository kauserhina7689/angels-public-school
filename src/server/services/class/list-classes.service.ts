import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";

export interface ClassSummary {
  session: string;
  class_name: string;
  category?: string;
  resultTemplateId?: string;
  _id: string;
  students: string[];
  subjects: {
    name: string;
    _id: string;
    evaluationType?: string;
    isOptional?: boolean;
    examMaxMarks?: Record<string, number>;
  }[];
  teacherIds: string[];
}

function mapToRecord(raw?: Map<string, number> | Record<string, number> | null): Record<string, number> | undefined {
  if (!raw) return undefined;
  if (raw instanceof Map) {
    if (raw.size === 0) return undefined;
    return Object.fromEntries(raw.entries());
  }
  const entries = Object.entries(raw).filter(([, v]) => typeof v === "number" && Number.isFinite(v) && v >= 0);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries);
}

export async function listClassesService(sessionId: string, teacherId?: string): Promise<ClassSummary[]> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const filter: Record<string, unknown> = { session: sessionObjId };
  if (teacherId) filter.teacherIds = new mongoose.Types.ObjectId(teacherId);

  const [classes, relations] = await Promise.all([
    ClassModel.find(filter).select("-__v -createdAt -updatedAt").lean(),
    ClassStudentRelationModel.find({ session_id: sessionObjId }).select("class_id student_id").lean(),
  ]);

  const studentsByClassId = new Map<string, string[]>();
  for (const rel of relations) {
    const cId = rel.class_id.toString();
    const stId = rel.student_id.toString();
    if (!studentsByClassId.has(cId)) {
      studentsByClassId.set(cId, []);
    }
    studentsByClassId.get(cId)!.push(stId);
  }

  return classes.map(({ _id, session, class_name, subjects, category, resultTemplateId, teacherIds = [] }) => {
    const classIdStr = (_id as mongoose.Types.ObjectId).toString();
    return {
      session: (session as mongoose.Types.ObjectId).toString(),
      class_name,
      category,
      resultTemplateId: resultTemplateId ? resultTemplateId.toString() : undefined,
      _id: classIdStr,
      students: studentsByClassId.get(classIdStr) || [],
      subjects: subjects.map(({ name, _id: subId, evaluationType, isOptional, examMaxMarks }) => ({
        name,
        _id: subId!.toString(),
        evaluationType: evaluationType as "number" | "grade",
        isOptional: Boolean(isOptional),
        examMaxMarks: mapToRecord(examMaxMarks),
      })),
      teacherIds: (teacherIds as unknown as mongoose.Types.ObjectId[]).map((id) => id.toString()),
    };
  });
}
