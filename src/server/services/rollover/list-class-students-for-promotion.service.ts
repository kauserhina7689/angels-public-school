import mongoose, { Types } from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { StudentDocument } from "@/server/DB/models/student";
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
  const sourceClassObjId = new mongoose.Types.ObjectId(sourceClassId);
  const sourceSessionObjId = new mongoose.Types.ObjectId(sourceSessionId);

  const sourceClass = await ClassModel.findById(sourceClassObjId).lean();
  if (!sourceClass) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  const sourceRelations = await ClassStudentRelationModel.find({
    class_id: sourceClassObjId,
    session_id: sourceSessionObjId,
  })
    .populate("student_id")
    .lean();

  const studentIds = sourceRelations
    .map((r) => r.student_id?._id || r.student_id)
    .filter(Boolean);

  const targetRelationsMap = new Map<
    string,
    { _id: string; class_name: string; rollnumber: string }
  >();

  if (targetSessionId && studentIds.length > 0) {
    const targetSessionObjId = new mongoose.Types.ObjectId(targetSessionId);
    const targetRelations = await ClassStudentRelationModel.find({
      session_id: targetSessionObjId,
      student_id: { $in: studentIds },
    })
      .populate("class_id", "_id class_name")
      .lean();

    for (const tr of targetRelations) {
      const sId = tr.student_id.toString();
      const clsDoc = tr.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
      targetRelationsMap.set(sId, {
        _id: clsDoc?._id ? clsDoc._id.toString() : String(tr.class_id || ""),
        class_name: clsDoc?.class_name || "Unassigned",
        rollnumber: tr.rollnumber || "",
      });
    }
  }

  const results: PromotionCandidateStudent[] = [];

  for (const rel of sourceRelations) {
    const student = rel.student_id as unknown as StudentDocument;
    if (!student) continue;

    const sId = (student._id as Types.ObjectId).toString();
    const targetClassInfo = targetRelationsMap.get(sId);

    const rawRoll = rel.rollnumber != null ? String(rel.rollnumber).trim() : "";
    results.push({
      _id: sId,
      name: student.name,
      fatherName: student.fatherName || "",
      serialNumber: student.serialNumber,
      currentRollNumber: rawRoll || "—",
      image_url: student.image_url || "",
      isAlreadyEnrolledInTargetSession: !!targetClassInfo,
      targetSessionClass: targetClassInfo,
    });
  }

  // Natural sort by roll number (e.g. 1, 2, 10, 10A), fallback to serial number
  return results.sort((a, b) => {
    const rollA = a.currentRollNumber != null ? String(a.currentRollNumber).trim() : "";
    const rollB = b.currentRollNumber != null ? String(b.currentRollNumber).trim() : "";
    if (rollA && rollB && rollA !== "—" && rollB !== "—") {
      const cmp = rollA.localeCompare(rollB, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (cmp !== 0) return cmp;
    }
    return (a.serialNumber ?? 0) - (b.serialNumber ?? 0);
  });
}
