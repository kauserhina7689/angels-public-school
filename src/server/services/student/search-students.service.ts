import mongoose, { Types, FilterQuery } from "mongoose";
import { StudentModel, StudentDocument } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";

export interface StudentSearchResult {
  _id: string;
  name: string;
  rollnumber: string;
  class_id: string;
  class_name: string;
  serialNumber: number;
  fatherName: string;
  mobileNumber: number;
  image_url?: string;
}

export interface SearchStudentsParams {
  sessionId: string;
  query: string;
  classId?: string;
  limit?: number;
}

export async function searchStudentsService(
  params: SearchStudentsParams
): Promise<StudentSearchResult[]> {
  const { sessionId, query, classId, limit = 15 } = params;

  if (!sessionId || !Types.ObjectId.isValid(sessionId)) {
    return [];
  }

  const trimmed = query?.trim() || "";
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  // If classId is specified, restrict search within this class in junction
  const relationFilter: FilterQuery<unknown> = {
    session_id: sessionObjId,
  };
  if (classId && Types.ObjectId.isValid(classId)) {
    relationFilter.class_id = new mongoose.Types.ObjectId(classId);
  }

  // 1. If query is empty, return first N enrolled students in session/class
  if (!trimmed) {
    const relations = await ClassStudentRelationModel.find(relationFilter)
      .populate("student_id", "name fatherName mobileNumber serialNumber image_url academicStatus")
      .populate("class_id", "_id class_name")
      .limit(limit)
      .lean();

    return relations
      .filter((r) => {
        const s = r.student_id as unknown as StudentDocument;
        return s && s.academicStatus !== "passed_out" && s.academicStatus !== "left_school";
      })
      .map((r) => {
        const s = r.student_id as unknown as StudentDocument;
        const c = r.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
        return {
          _id: (s._id as Types.ObjectId).toString(),
          name: s.name,
          rollnumber: r.rollnumber || "—",
          class_id: c?._id ? c._id.toString() : String(r.class_id || ""),
          class_name: c?.class_name || "Unassigned",
          serialNumber: s.serialNumber,
          fatherName: s.fatherName || "",
          mobileNumber: s.mobileNumber,
          image_url: s.image_url,
        };
      });
  }

  // 2. Find students matching roll number in junction
  const rollMatchedRelations = await ClassStudentRelationModel.find({
    ...relationFilter,
    rollnumber: { $regex: `^${trimmed}`, $options: "i" },
  })
    .select("student_id")
    .limit(limit)
    .lean();

  const rollMatchedStudentIds = rollMatchedRelations.map((r) => r.student_id);

  // 3. Search Student collection by Name, Father's Name, Serial No, or Mobile No
  const studentConditions: FilterQuery<StudentDocument>[] = [
    { name: { $regex: trimmed, $options: "i" } },
    { fatherName: { $regex: trimmed, $options: "i" } },
  ];

  const parsedNum = Number(trimmed);
  if (!isNaN(parsedNum) && parsedNum > 0) {
    studentConditions.push({ serialNumber: parsedNum });
    studentConditions.push({ mobileNumber: parsedNum });
  }

  if (rollMatchedStudentIds.length > 0) {
    studentConditions.push({ _id: { $in: rollMatchedStudentIds } });
  }

  const matchingStudents = await StudentModel.find({
    $or: studentConditions,
    academicStatus: { $nin: ["passed_out", "left_school"] },
  })
    .select("_id name fatherName mobileNumber serialNumber image_url")
    .limit(limit * 2)
    .lean();

  if (matchingStudents.length === 0) {
    return [];
  }

  const matchedIds = matchingStudents.map((s) => s._id);

  // 4. Fetch junction enrollment records for these matching students in the current session
  const enrollments = await ClassStudentRelationModel.find({
    ...relationFilter,
    student_id: { $in: matchedIds },
  })
    .populate("class_id", "_id class_name")
    .limit(limit)
    .lean();

  const enrollmentMap = new Map<
    string,
    { class_id: string; class_name: string; rollnumber: string }
  >();

  for (const enr of enrollments) {
    const sId = enr.student_id.toString();
    const classDoc = enr.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
    enrollmentMap.set(sId, {
      class_id: classDoc?._id ? classDoc._id.toString() : String(enr.class_id || ""),
      class_name: classDoc?.class_name || "Unassigned",
      rollnumber: enr.rollnumber || "—",
    });
  }

  const results: StudentSearchResult[] = [];
  for (const student of matchingStudents) {
    const sId = (student._id as Types.ObjectId).toString();
    const enrollment = enrollmentMap.get(sId);

    // If scoped to a specific class and student is not in that class, skip
    if (classId && !enrollment) continue;

    results.push({
      _id: sId,
      name: student.name,
      rollnumber: enrollment?.rollnumber || "—",
      class_id: enrollment?.class_id || "",
      class_name: enrollment?.class_name || "Unassigned",
      serialNumber: student.serialNumber,
      fatherName: student.fatherName || "",
      mobileNumber: student.mobileNumber,
      image_url: student.image_url,
    });

    if (results.length >= limit) break;
  }

  return results;
}
