import { Document, Model, Schema, Types, model, models } from "mongoose";
import { StudentDocument } from "./student";
import { ClassDocument } from "./Class";
import { ISession } from "./session";

export type EnrollmentType = "admission" | "promotion" | "repeat" | "jump";

export interface ClassStudentRelationDocument extends Document {
  student_id: Types.ObjectId;
  class_id: Types.ObjectId;
  session_id: Types.ObjectId;
  rollnumber: string;
  enrolledVia?: EnrollmentType;
  optionalSubjects?: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PopulatedClassStudentRelation
  extends Omit<ClassStudentRelationDocument, "student_id" | "class_id" | "session_id"> {
  student_id: StudentDocument;
  class_id: ClassDocument;
  session_id: ISession;
}

const ClassStudentRelationSchema = new Schema<ClassStudentRelationDocument>(
  {
    student_id: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    class_id: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },
    session_id: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
      index: true,
    },
    rollnumber: {
      type: String,
      required: true,
      trim: true,
    },
    enrolledVia: {
      type: String,
      enum: ["admission", "promotion", "repeat", "jump"],
      default: "admission",
    },
    optionalSubjects: [
      {
        type: Schema.Types.ObjectId,
        ref: "Class.subjects",
      },
    ],
  },
  { timestamps: true, collection: "classstudentrelations" }
);

// One class per student per academic session
ClassStudentRelationSchema.index({ student_id: 1, session_id: 1 }, { unique: true });

// Class roster per session query
ClassStudentRelationSchema.index({ class_id: 1, session_id: 1 });

// Unique roll number per class per session
ClassStudentRelationSchema.index(
  { class_id: 1, session_id: 1, rollnumber: 1 },
  { unique: true }
);

export const ClassStudentRelationModel: Model<ClassStudentRelationDocument> =
  models?.ClassStudentRelation ||
  model<ClassStudentRelationDocument>("ClassStudentRelation", ClassStudentRelationSchema);
