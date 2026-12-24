import mongoose, { Types } from "mongoose";
import { Session } from "@/server/DB/models/session";
import { ClassModel } from "@/server/DB/models/Class";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { MarksModel } from "@/server/DB/models/marks";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";
import { FeePaymentModel } from "@/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "@/server/DB/models/StudentFeeCustomization";
import { HolidayModel } from "@/server/DB/models/holiday";
import { AssignmentModel } from "@/server/DB/models/assignment";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { RolloverJob } from "@/server/DB/models/RolloverJob";
import { RolloverStudentDraft } from "@/server/DB/models/RolloverStudentDraft";
import { StudentModel } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface SessionDeleteCounts {
  classes: number;
  enrollments: number;
  marks: number;
  attendance: number;
  feeStructures: number;
  feePayments: number;
  feeCustomizations: number;
  holidays: number;
  assignments: number;
  resultTemplates: number;
  rolloverJobs: number;
  rolloverDrafts: number;
}

export interface SessionDeletePreview {
  session: { _id: string; name: string };
  isLastSession: boolean;
  counts: SessionDeleteCounts;
}

export interface DeleteSessionCascadeResult {
  deletedSessionId: string;
  deletedSessionName: string;
  nextSessionId: string | null;
  counts: SessionDeleteCounts;
}

export async function getSessionDeletePreviewService(
  sessionId: string
): Promise<SessionDeletePreview> {
  if (!Types.ObjectId.isValid(sessionId)) {
    throw new AppError("Invalid session id", HttpStatus.BAD_REQUEST);
  }

  const sessionObjId = new Types.ObjectId(sessionId);
  const [session, totalSessions, classDocs, jobDocs] = await Promise.all([
    Session.findById(sessionObjId).select("_id name").lean<{ _id: Types.ObjectId; name: string }>(),
    Session.countDocuments(),
    ClassModel.find({ session: sessionObjId }).select("_id").lean<{ _id: Types.ObjectId }[]>(),
    RolloverJob.find({
      $or: [{ sourceSessionId: sessionObjId }, { targetSessionId: sessionObjId }],
    })
      .select("_id")
      .lean<{ _id: Types.ObjectId }[]>(),
  ]);

  if (!session) {
    throw new AppError("Session not found", HttpStatus.NOT_FOUND);
  }

  const classIds = classDocs.map((c) => c._id);
  const jobIds = jobDocs.map((j) => j._id);

  const [
    enrollments,
    marks,
    attendance,
    feeStructures,
    feePayments,
    feeCustomizations,
    holidays,
    assignments,
    resultTemplates,
    rolloverDrafts,
  ] = await Promise.all([
    ClassStudentRelationModel.countDocuments({ session_id: sessionObjId }),
    classIds.length ? MarksModel.countDocuments({ class_id: { $in: classIds } }) : 0,
    classIds.length ? AttendanceModel.countDocuments({ class_id: { $in: classIds } }) : 0,
    FeeStructureModel.countDocuments({ session_id: sessionObjId }),
    FeePaymentModel.countDocuments({ session_id: sessionObjId }),
    StudentFeeCustomizationModel.countDocuments({ session_id: sessionObjId }),
    HolidayModel.countDocuments({ session_id: sessionObjId }),
    AssignmentModel.countDocuments({ session_id: sessionObjId }),
    ResultTemplateModel.countDocuments({ session: sessionObjId }),
    jobIds.length ? RolloverStudentDraft.countDocuments({ jobId: { $in: jobIds } }) : 0,
  ]);

  return {
    session: { _id: session._id.toString(), name: session.name },
    isLastSession: totalSessions <= 1,
    counts: {
      classes: classIds.length,
      enrollments,
      marks,
      attendance,
      feeStructures,
      feePayments,
      feeCustomizations,
      holidays,
      assignments,
      resultTemplates,
      rolloverJobs: jobIds.length,
      rolloverDrafts,
    },
  };
}

export async function deleteSessionCascadeService(
  sessionId: string,
  confirmName: string
): Promise<DeleteSessionCascadeResult> {
  if (!Types.ObjectId.isValid(sessionId)) {
    throw new AppError("Invalid session id", HttpStatus.BAD_REQUEST);
  }

  const sessionObjId = new Types.ObjectId(sessionId);
  const [session, totalSessions] = await Promise.all([
    Session.findById(sessionObjId).select("_id name").lean<{ _id: Types.ObjectId; name: string }>(),
    Session.countDocuments(),
  ]);

  if (!session) {
    throw new AppError("Session not found", HttpStatus.NOT_FOUND);
  }

  if (totalSessions <= 1) {
    throw new AppError(
      "Cannot delete the only remaining academic session.",
      HttpStatus.BAD_REQUEST
    );
  }

  if (confirmName.trim() !== session.name) {
    throw new AppError(
      `Confirmation name "${confirmName.trim()}" does not match session "${session.name}".`,
      HttpStatus.BAD_REQUEST
    );
  }

  const dbSession = await mongoose.startSession();
  let counts: SessionDeleteCounts = {
    classes: 0,
    enrollments: 0,
    marks: 0,
    attendance: 0,
    feeStructures: 0,
    feePayments: 0,
    feeCustomizations: 0,
    holidays: 0,
    assignments: 0,
    resultTemplates: 0,
    rolloverJobs: 0,
    rolloverDrafts: 0,
  };

  try {
    // MongoDB transactions require strictly sequential operations on the same ClientSession
    await dbSession.withTransaction(async () => {
      const classDocs = await ClassModel.find({ session: sessionObjId })
        .select("_id")
        .session(dbSession)
        .lean<{ _id: Types.ObjectId }[]>();
      const jobDocs = await RolloverJob.find({
        $or: [{ sourceSessionId: sessionObjId }, { targetSessionId: sessionObjId }],
      })
        .select("_id")
        .session(dbSession)
        .lean<{ _id: Types.ObjectId }[]>();

      const classIds = classDocs.map((c) => c._id);
      const jobIds = jobDocs.map((j) => j._id);

      const marksRes = classIds.length
        ? await MarksModel.deleteMany({ class_id: { $in: classIds } }, { session: dbSession })
        : { deletedCount: 0 };
      const attendanceRes = classIds.length
        ? await AttendanceModel.deleteMany({ class_id: { $in: classIds } }, { session: dbSession })
        : { deletedCount: 0 };
      const enrollRes = await ClassStudentRelationModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const feePayRes = await FeePaymentModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const feeStructRes = await FeeStructureModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const feeCustRes = await StudentFeeCustomizationModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const holidayRes = await HolidayModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const assignmentRes = await AssignmentModel.deleteMany(
        { session_id: sessionObjId },
        { session: dbSession }
      );
      const templateRes = await ResultTemplateModel.deleteMany(
        { session: sessionObjId },
        { session: dbSession }
      );
      const draftRes = jobIds.length
        ? await RolloverStudentDraft.deleteMany({ jobId: { $in: jobIds } }, { session: dbSession })
        : { deletedCount: 0 };
      const jobRes = jobIds.length
        ? await RolloverJob.deleteMany({ _id: { $in: jobIds } }, { session: dbSession })
        : { deletedCount: 0 };
      const classRes = await ClassModel.deleteMany(
        { session: sessionObjId },
        { session: dbSession }
      );

      // Clear dangling references on student master records without deleting the students
      await StudentModel.updateMany(
        { "exitDetails.fromSessionId": sessionObjId },
        { $unset: { "exitDetails.fromSessionId": "", "exitDetails.fromClassId": "" } },
        { session: dbSession }
      );

      await Session.deleteOne({ _id: sessionObjId }, { session: dbSession });

      counts = {
        classes: classRes.deletedCount ?? 0,
        enrollments: enrollRes.deletedCount ?? 0,
        marks: marksRes.deletedCount ?? 0,
        attendance: attendanceRes.deletedCount ?? 0,
        feeStructures: feeStructRes.deletedCount ?? 0,
        feePayments: feePayRes.deletedCount ?? 0,
        feeCustomizations: feeCustRes.deletedCount ?? 0,
        holidays: holidayRes.deletedCount ?? 0,
        assignments: assignmentRes.deletedCount ?? 0,
        resultTemplates: templateRes.deletedCount ?? 0,
        rolloverJobs: jobRes.deletedCount ?? 0,
        rolloverDrafts: draftRes.deletedCount ?? 0,
      };
    });
  } finally {
    await dbSession.endSession();
  }

  const latestRemaining = await Session.findOne()
    .sort({ startDate: -1 })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();

  return {
    deletedSessionId: session._id.toString(),
    deletedSessionName: session.name,
    nextSessionId: latestRemaining?._id?.toString() ?? null,
    counts,
  };
}
