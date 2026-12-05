import { ClassModel } from "@/server/DB/models/Class";
import { ClassInput } from "@/server/validators/class.validator";

export async function createClassService(sessionId: string, input: ClassInput): Promise<void> {
  await ClassModel.create({
    class_name: input.class_name,
    category: input.category,
    subjects: input.subjects.map((s) => ({ name: s.name, evaluationType: s.evaluationType, isOptional: s.isOptional })),
    teacherIds: input.teacherIds,
    session: sessionId,
  });
}
