import mongoose from "mongoose";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";

export interface UpdateOptionalSubjectsInput {
  classId: string;
  sessionId: string;
  assignments: {
    studentId: string;
    optionalSubjects: string[];
  }[];
}

export async function updateOptionalSubjectsService(input: UpdateOptionalSubjectsInput): Promise<void> {
  const { classId, sessionId, assignments } = input;
  const classObjId = new mongoose.Types.ObjectId(classId);
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  const bulkOps = assignments.map(assignment => {
    return {
      updateOne: {
        filter: {
          class_id: classObjId,
          session_id: sessionObjId,
          student_id: new mongoose.Types.ObjectId(assignment.studentId)
        },
        update: {
          $set: {
            optionalSubjects: assignment.optionalSubjects.map(id => new mongoose.Types.ObjectId(id))
          }
        }
      }
    };
  });

  if (bulkOps.length > 0) {
    await ClassStudentRelationModel.bulkWrite(bulkOps);
  }
}
