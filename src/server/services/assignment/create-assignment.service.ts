import mongoose from "mongoose";
import { AssignmentModel } from "@/server/DB/models/assignment";
import { CreateAssignmentInput } from "@/server/validators/assignment.validator";

export async function createAssignmentService(sessionId: string, input: CreateAssignmentInput): Promise<void> {
  await AssignmentModel.create({
    date: new Date(),
    class_id: new mongoose.Types.ObjectId(input.class_id),
    assignments: input.assignments,
    session_id: sessionId,
  });
}
