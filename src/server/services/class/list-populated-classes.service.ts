import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { StudentDocument, StudentModel } from "@/server/DB/models/student";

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
}

export interface PopulatedClass {
  session: string;
  class_name: string;
  _id: string;
  students: PopulatedClassStudent[];
}

export async function listPopulatedClassesService(sessionId: string): Promise<PopulatedClass[]> {
  await StudentModel.init();

  const classes = await ClassModel.find({ session: sessionId })
    .select("-__v -createdAt -updatedAt")
    .populate(
      "students",
      "_id name fatherName classes motherName address mobileNumber adhaarNumber serialNumber rollnumber bloodGroup dob image_url image_public_id"
    );

  return classes.map(({ students, _id, class_name }) => ({
    session: sessionId,
    class_name,
    _id: (_id as mongoose.Types.ObjectId).toString(),
    students: students.map((student) => {
      const {
        _id: stId,
        name,
        fatherName,
        motherName,
        address,
        mobileNumber,
        adhaarNumber,
        serialNumber,
        bloodGroup,
        dob,
        image_url,
        image_public_id,
        classes,
      } = student as unknown as StudentDocument;

      return {
        _id: (stId as mongoose.Types.ObjectId).toString(),
        class_id: (_id as mongoose.Types.ObjectId).toString(),
        name,
        fatherName,
        motherName,
        address,
        mobileNumber,
        adhaarNumber,
        serialNumber,
        rollnumber: classes.find((c) => (c.session_id as mongoose.Types.ObjectId).toString() === sessionId)!
          .rollnumber,
        bloodGroup,
        dob,
        image_url,
        image_public_id,
      };
    }),
  }));
}
