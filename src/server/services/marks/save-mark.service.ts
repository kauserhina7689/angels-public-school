import { examMaxMarks } from "@/lib/utils";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveMarkInput } from "@/server/validators/marks.validator";

export async function saveMarkService(input: SaveMarkInput): Promise<void> {
  await MarksModel.findOneAndUpdate(
    {
      examType: input.examType,
      class_id: input.classId,
      subject_id: input.subjectId,
      student_id: input.studentId,
    },
    {
      $set: { obtained: input.obtained, absent: input.absent },
      $setOnInsert: { max: examMaxMarks[input.examType] },
    },
    { upsert: true, new: true, runValidators: true }
  );
}
