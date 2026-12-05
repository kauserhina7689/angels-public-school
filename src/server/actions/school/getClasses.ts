"use server";

import { connectDB } from "@/server/DB";
import { getCurrentSession } from "./session";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import mongoose from "mongoose";
import { StudentDocument } from "@/server/DB/models/student";

export async function getClasses() {
  try {
    await connectDB();
    const session = await getCurrentSession();
    if (!session) return [];

    const sessionObjId = new mongoose.Types.ObjectId(session);
    const [classes, relations] = await Promise.all([
      ClassModel.find({ session: sessionObjId }).select("-__v -createdAt -updatedAt").lean(),
      ClassStudentRelationModel.find({ session_id: sessionObjId }).select("class_id student_id").lean(),
    ]);

    const studentsByClassId = new Map<string, string[]>();
    for (const rel of relations) {
      const cId = rel.class_id.toString();
      const stId = rel.student_id.toString();
      if (!studentsByClassId.has(cId)) {
        studentsByClassId.set(cId, []);
      }
      studentsByClassId.get(cId)!.push(stId);
    }

    return classes.map(({ _id, session: sess, class_name, subjects }) => {
      const classIdStr = (_id as mongoose.Types.ObjectId).toString();
      return {
        session: (sess as mongoose.Types.ObjectId).toString(),
        class_name,
        _id: classIdStr,
        students: studentsByClassId.get(classIdStr) || [],
        subjects: subjects.map(({ name, _id: subId }) => ({
          name,
          _id: subId!.toString(),
        })),
      };
    });
  } catch (error) {
    console.log(error);
    return [];
  }
}

export async function getPopulatedClasses() {
  try {
    await connectDB();
    const session = (await getCurrentSession())!;
    if (!session) return [];

    const sessionObjId = new mongoose.Types.ObjectId(session);
    const [classes, relations] = await Promise.all([
      ClassModel.find({ session: sessionObjId }).select("-__v -createdAt -updatedAt").lean(),
      ClassStudentRelationModel.find({ session_id: sessionObjId })
        .populate("student_id")
        .lean(),
    ]);

    const studentsByClassId = new Map<string, Array<Record<string, unknown>>>();
    for (const rel of relations) {
      const student = rel.student_id as unknown as StudentDocument;
      if (!student) continue;

      const cId = rel.class_id.toString();
      if (!studentsByClassId.has(cId)) {
        studentsByClassId.set(cId, []);
      }

      studentsByClassId.get(cId)!.push({
        _id: (student._id as mongoose.Types.ObjectId).toString(),
        class_id: cId,
        name: student.name,
        fatherName: student.fatherName,
        motherName: student.motherName,
        address: student.address,
        mobileNumber: student.mobileNumber,
        adhaarNumber: student.adhaarNumber,
        serialNumber: student.serialNumber,
        rollnumber: rel.rollnumber || "—",
        bloodGroup: student.bloodGroup,
        dob: student.dob,
        image_url: student.image_url,
        image_public_id: student.image_public_id,
      });
    }

    return classes.map(({ _id, class_name }) => {
      const classIdStr = (_id as mongoose.Types.ObjectId).toString();
      return {
        session,
        class_name,
        _id: classIdStr,
        students: studentsByClassId.get(classIdStr) || [],
      };
    });
  } catch (error) {
    console.log(error);
    return [];
  }
}
