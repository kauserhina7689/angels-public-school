import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { AssignmentGroup } from "./types.assignment";
import { AssignmentFormData } from "./schema.assignment";

export async function listAssignments(): Promise<ApiSuccess<AssignmentGroup[]>> {
  return api.get("/assignments");
}

export async function createAssignment(data: AssignmentFormData): Promise<ApiSuccess<null>> {
  const payload = {
    class_id: data.class_id,
    assignments: data.assignments.map((a) => ({
      subject: a.subject,
      title: a.title,
      description: a.description,
      file: { image_public_id: a.file.image_public_id, image_url: a.file.image_url },
    })),
  };
  return api.post("/assignments", payload);
}

export async function deleteAssignment(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/assignments/${id}`);
}
