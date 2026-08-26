import { ClassModel } from "@/server/DB/models/Class";
import { ClassInput } from "@/server/validators/class.validator";

export async function createClassService(sessionId: string, input: ClassInput): Promise<void> {
  await ClassModel.create({
    class_name: input.class_name,
    subjects: input.subjects.map((s) => ({ name: s.name })),
    session: sessionId,
  });
}
