import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { StudentDocument } from "@/server/DB/models/student";

export interface PopulatedClassStudent {
  _id: string;
  class_id: string;
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  rollnumber: string;
  bloodGroup: string;
  dob: Date;
  image_url: string;
  image_public_id: string;
  optionalSubjects?: string[];
}

export interface PopulatedClass {
  session: string;
  class_name: string;
  _id: string;
  students: PopulatedClassStudent[];
}

export async function listPopulatedClassesService(sessionId: string, teacherId?: string): Promise<PopulatedClass[]> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const filter: Record<string, unknown> = { session: sessionObjId };
  if (teacherId) filter.teacherIds = new mongoose.Types.ObjectId(teacherId);

  const [classes, relations] = await Promise.all([
    ClassModel.find(filter).select("-__v -createdAt -updatedAt").lean(),
    ClassStudentRelationModel.find({ session_id: sessionObjId })
      .populate("student_id")
      .lean(),
  ]);

  const studentsByClassId = new Map<string, PopulatedClassStudent[]>();

  for (const rel of relations) {
    const student = rel.student_id as unknown as StudentDocument;
    if (!student) continue;

    const classIdStr = rel.class_id.toString();
    if (!studentsByClassId.has(classIdStr)) {
      studentsByClassId.set(classIdStr, []);
    }

    studentsByClassId.get(classIdStr)!.push({
      _id: (student._id as mongoose.Types.ObjectId).toString(),
      class_id: classIdStr,
      name: student.name,
      fatherName: student.fatherName || "",
      motherName: student.motherName || "",
      address: student.address || "",
      mobileNumber: student.mobileNumber,
      adhaarNumber: student.adhaarNumber,
      serialNumber: student.serialNumber,
      rollnumber: rel.rollnumber || "—",
      bloodGroup: student.bloodGroup,
      dob: student.dob,
      image_url: student.image_url || "",
      image_public_id: student.image_public_id || "",
      optionalSubjects: rel.optionalSubjects?.map(id => id.toString()) || [],
    });
  }

  return classes.map(({ _id, class_name }) => {
    const classIdStr = (_id as mongoose.Types.ObjectId).toString();
    const students = studentsByClassId.get(classIdStr) || [];

    // Sort by roll number if numeric, else serial number
    students.sort((a, b) => {
      const numA = parseInt(a.rollnumber, 10);
      const numB = parseInt(b.rollnumber, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.serialNumber - b.serialNumber;
    });

    return {
      session: sessionId,
      class_name,
      _id: classIdStr,
      students,
    };
  });
}
