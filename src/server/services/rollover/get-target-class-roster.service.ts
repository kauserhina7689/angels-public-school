import mongoose, { Types } from "mongoose";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { StudentDocument } from "@/server/DB/models/student";
import { ClassModel } from "@/server/DB/models/Class";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface TargetClassEnrolledStudent {
  _id: string;
  name: string;
  fatherName: string;
  serialNumber: number;
  rollnumber: string;
  image_url: string;
  enrolledVia?: string;
}

export interface TargetClassRosterResult {
  classId: string;
  className: string;
  sessionId: string;
  students: TargetClassEnrolledStudent[];
}

export async function getTargetClassRosterService(
  targetSessionId: string,
  targetClassId: string
): Promise<TargetClassRosterResult> {
  const sessionObjId = new mongoose.Types.ObjectId(targetSessionId);
  const classObjId = new mongoose.Types.ObjectId(targetClassId);

  const targetClass = await ClassModel.findOne({
    _id: classObjId,
    session: sessionObjId,
  })
    .select("_id class_name")
    .lean();

  if (!targetClass) {
    throw new AppError(
      "The selected target class does not exist or does not belong to the selected academic session.",
      HttpStatus.NOT_FOUND
    );
  }

  const relations = await ClassStudentRelationModel.find({
    session_id: sessionObjId,
    class_id: classObjId,
  })
    .populate("student_id")
    .lean();

  const students: TargetClassEnrolledStudent[] = [];

  for (const rel of relations) {
    const sDoc = rel.student_id as unknown as StudentDocument;
    if (!sDoc) continue;

    students.push({
      _id: (sDoc._id as Types.ObjectId).toString(),
      name: sDoc.name,
      fatherName: sDoc.fatherName || "",
      serialNumber: sDoc.serialNumber,
      rollnumber: rel.rollnumber || "—",
      image_url: sDoc.image_url || "",
      enrolledVia: rel.enrolledVia,
    });
  }

  // Natural sort by roll number, fallback to serial number
  students.sort((a, b) => {
    if (a.rollnumber && b.rollnumber && a.rollnumber !== "—" && b.rollnumber !== "—") {
      const cmp = a.rollnumber.localeCompare(b.rollnumber, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (cmp !== 0) return cmp;
    }
    return a.serialNumber - b.serialNumber;
  });

  return {
    classId: targetClass._id.toString(),
    className: targetClass.class_name,
    sessionId: targetSessionId,
    students,
  };
}
