import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentModel, StudentDocument } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface PromotionCandidateStudent {
  _id: string;
  name: string;
  fatherName: string;
  serialNumber: number;
  currentRollNumber: string;
  image_url: string;
  isAlreadyEnrolledInTargetSession: boolean;
  targetSessionClass?: {
    _id: string;
    class_name: string;
    rollnumber: string;
  };
}

export async function listClassStudentsForPromotionService(
  sourceSessionId: string,
  sourceClassId: string,
  targetSessionId?: string
): Promise<PromotionCandidateStudent[]> {
  const sourceClass = await ClassModel.findById(sourceClassId).lean();
  if (!sourceClass) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const students = await StudentModel.find({
    "classes.class_id": new mongoose.Types.ObjectId(sourceClassId),
    "classes.session_id": new mongoose.Types.ObjectId(sourceSessionId),
  })
    .select("name fatherName serialNumber image_url classes")
    .populate({
      path: "classes.class_id",
      select: "_id class_name session",
    })
    .lean();

  const results: PromotionCandidateStudent[] = students.map((st) => {
    const raw = st as unknown as StudentDocument;
    const sourceEnrollment = raw.classes?.find(
      (c) =>
        (c.session_id as Types.ObjectId)?.toString() === sourceSessionId &&
        ((c.class_id as unknown as { _id: Types.ObjectId })?._id?.toString() === sourceClassId ||
          (c.class_id as Types.ObjectId)?.toString() === sourceClassId)
    );

    const targetEnrollment = targetSessionId
      ? raw.classes?.find((c) => (c.session_id as Types.ObjectId)?.toString() === targetSessionId)
      : undefined;

    const targetPopulatedClass = targetEnrollment?.class_id as unknown as {
      _id: Types.ObjectId;
      class_name: string;
    } | undefined;

    return {
      _id: (raw._id as Types.ObjectId).toString(),
      name: raw.name,
      fatherName: raw.fatherName || "",
      serialNumber: raw.serialNumber,
      currentRollNumber: sourceEnrollment?.rollnumber || "—",
      image_url: raw.image_url || "",
      isAlreadyEnrolledInTargetSession: !!targetEnrollment,
      targetSessionClass: targetPopulatedClass?._id
        ? {
            _id: targetPopulatedClass._id.toString(),
            class_name: targetPopulatedClass.class_name,
            rollnumber: targetEnrollment?.rollnumber || "",
          }
        : undefined,
    };
  });

  // Sort by roll number numerically if possible, otherwise by serial number
  return results.sort((a, b) => {
    const numA = parseInt(a.currentRollNumber, 10);
    const numB = parseInt(b.currentRollNumber, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.serialNumber - b.serialNumber;
  });
}
