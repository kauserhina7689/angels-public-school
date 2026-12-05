import mongoose, { Types } from "mongoose";
import { AssignmentModel } from "@/server/DB/models/assignment";
import { ClassModel } from "@/server/DB/models/Class";

export interface AssignmentGroup {
  _id: string;
  date: Date;
  class_id: string;
  class_name: string;
  session: string;
  subjects: { name: string; _id: string }[];
  assignments: {
    subject: string;
    title: string;
    description: string;
    file: { image_url: string; image_public_id: string };
  }[];
}

export async function listAssignmentsService(sessionId: string, teacherId?: string): Promise<AssignmentGroup[]> {
  const filter: Record<string, unknown> = { session_id: sessionId };
  if (teacherId) {
    const classes = await ClassModel.find({ session: sessionId, teacherIds: teacherId }).select("_id").lean();
    filter.class_id = { $in: classes.map((cls) => cls._id) };
  }
  const assignments = await AssignmentModel.find(filter)
    .populate({ path: "class_id", select: "class_name session subjects" })
    .select("-__v -createdAt -updatedAt")
    .sort({ date: -1 })
    .lean();

  return assignments
    .map(({ _id, class_id, date, assignments }) => {
      const cls = class_id as unknown as {
        _id: mongoose.Types.ObjectId;
        class_name: string;
        session: mongoose.Types.ObjectId;
        subjects: { name: string; _id: mongoose.Types.ObjectId }[];
      };

      return {
        _id: (_id as Types.ObjectId).toString(),
        date,
        class_id: cls?._id ? cls._id.toString() : "",
        class_name: cls?.class_name || "Unassigned",
        session: cls?.session ? cls.session.toString() : sessionId,
        subjects: (cls?.subjects || []).map((s) => ({ name: s.name, _id: s._id.toString() })),
        assignments: assignments.map((a) => ({
          subject: a.subject,
          title: a.title,
          description: a.description,
          file: { image_url: a.file?.image_url || "", image_public_id: a.file?.image_public_id || "" },
        })),
      };
    });
}
