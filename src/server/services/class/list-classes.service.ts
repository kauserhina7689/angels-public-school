import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";

export interface ClassSummary {
  session: string;
  class_name: string;
  category?: string;
  _id: string;
  students: string[];
  subjects: { name: string; _id: string; evaluationType?: string }[];
}

export async function listClassesService(sessionId: string): Promise<ClassSummary[]> {
  const classes = await ClassModel.find({ session: sessionId }).select("-__v -createdAt -updatedAt").lean();

  return classes.map(({ students, _id, session, class_name, subjects, category }) => ({
    session: (session as mongoose.Types.ObjectId).toString(),
    class_name,
    category,
    _id: (_id as mongoose.Types.ObjectId).toString(),
    students: (students as unknown as mongoose.Types.ObjectId[]).map((st) => st.toString()),
    subjects: subjects.map(({ name, _id, evaluationType }) => ({ name, _id: _id!.toString(), evaluationType: evaluationType as "number" | "grade" })),
  }));
}
