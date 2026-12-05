import { Types } from "mongoose";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface StudentProfile {
  _id: string;
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  rollnumber: number;
  bloodGroup: "A+" | "A−" | "B+" | "B−" | "AB+" | "AB−" | "O+" | "O−";
  dob: Date;
  image_url: string;
  image_public_id: string;
  password: string;
  academicStatus?: "active" | "passed_out" | "left_school";
  exitDetails?: {
    reason?: string;
    date?: Date;
    fromSessionId?: string | Types.ObjectId;
    fromClassId?: string | Types.ObjectId;
  };
  classes: {
    class_id: { class_name: string };
    session_id: { name: string };
    rollnumber: string;
    enrolledVia?: string;
  }[];
}

export async function getStudentService(id: string): Promise<StudentProfile> {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid student id", HttpStatus.BAD_REQUEST);
  }

  const [student, relations] = await Promise.all([
    StudentModel.findById(id, "-__v -createdAt -updatedAt").lean(),
    ClassStudentRelationModel.find({ student_id: new Types.ObjectId(id) })
      .populate("class_id", "class_name")
      .populate("session_id", "name")
      .lean(),
  ]);

  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  const classes = relations.map((r) => {
    const classDoc = r.class_id as unknown as { class_name?: string } | undefined;
    const sessionDoc = r.session_id as unknown as { name?: string } | undefined;
    return {
      class_id: { class_name: classDoc?.class_name || "Unassigned" },
      session_id: { name: sessionDoc?.name || "—" },
      rollnumber: r.rollnumber || "—",
      enrolledVia: r.enrolledVia,
    };
  });

  return {
    ...student,
    _id: student._id.toString(),
    classes,
  } as StudentProfile;
}
