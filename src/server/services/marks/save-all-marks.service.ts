import mongoose from "mongoose";
import { getExamMaxMarks } from "@/config/exams.config";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveAllMarksInput } from "@/server/validators/marks.validator";

export async function saveAllMarksService(input: SaveAllMarksInput): Promise<void> {
  const max = getExamMaxMarks(input.examType);
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    for (const mark of input.marks) {
      await MarksModel.findOneAndUpdate(
        {
          examType: input.examType,
          class_id: input.classId,
          subject_id: input.subjectId,
          student_id: mark.studentId,
        },
        {
          $set: { obtained: mark.obtained, absent: mark.absent },
          $setOnInsert: { max },
        },
        { upsert: true, new: true, runValidators: true, session }
      );
    }
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
