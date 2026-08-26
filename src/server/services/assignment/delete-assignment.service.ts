import { AssignmentModel } from "@/server/DB/models/assignment";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function deleteAssignmentService(id: string): Promise<void> {
  const deleted = await AssignmentModel.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Assignment not found or already deleted.", HttpStatus.NOT_FOUND);
  }

  await Promise.all(
    deleted.assignments
      .filter((a) => a.file?.image_public_id)
      .map((a) => deleteFromCloudinary(a.file.image_public_id).catch(() => null))
  );
}
