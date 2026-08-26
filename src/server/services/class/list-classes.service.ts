import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";

export interface ClassSummary {
  session: string;
  class_name: string;
  _id: string;
  students: string[];
  subjects: { name: string; _id: string }[];
}

export async function listClassesService(sessionId: string): Promise<ClassSummary[]> {
  const classes = await ClassModel.find({ session: sessionId }).select("-__v -createdAt -updatedAt");

  return classes.map(({ students, _id, session, class_name, subjects }) => ({
    session: (session as mongoose.Types.ObjectId).toString(),
    class_name,
    _id: (_id as mongoose.Types.ObjectId).toString(),
    students: (students as unknown as mongoose.Types.ObjectId[]).map((st) => st.toString()),
    subjects: subjects.map(({ name, _id }) => ({ name, _id: _id!.toString() })),
  }));
}
