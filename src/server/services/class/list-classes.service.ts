import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";

export interface ClassSummary {
  session: string;
  class_name: string;
  category?: string;
  _id: string;
  students: string[];
  subjects: { name: string; _id: string; evaluationType?: string }[];
  teacherIds: string[];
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

  return classes.map(({ _id, session, class_name, subjects, category, teacherIds = [] }) => {
    const classIdStr = (_id as mongoose.Types.ObjectId).toString();
    return {
      session: (session as mongoose.Types.ObjectId).toString(),
      class_name,
      category,
      _id: classIdStr,
      students: studentsByClassId.get(classIdStr) || [],
      subjects: subjects.map(({ name, _id: subId, evaluationType }) => ({
        name,
        _id: subId!.toString(),
        evaluationType: evaluationType as "number" | "grade",
      })),
      teacherIds: (teacherIds as unknown as mongoose.Types.ObjectId[]).map((id) => id.toString()),
    };
  });
}
