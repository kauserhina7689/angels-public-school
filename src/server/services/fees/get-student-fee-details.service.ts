import mongoose, { Types } from "mongoose";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { Session } from "@/server/DB/models/session";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";
import { FeePaymentModel, FeePaymentDocument } from "@/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "@/server/DB/models/StudentFeeCustomization";
import { evaluateStudentFeeAccount } from "./fee-allocation-engine";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface StudentFeeDetailsResponse {
  student: {
    _id: string;
    name: string;
    fatherName: string;
    mobileNumber: number;
    serialNumber: number;
    rollnumber: string;
    class_id: string;
    class_name: string;
  };
  structureName: string;
  concession: {
    discountType: "percentage" | "fixed";
    discountValue: number;
    reason: string;
    exemptedHeadIds?: string[];
    customHeadAmounts?: { head_id: string; amount: number }[];
  } | null;
  summary: {
    grossTotal: number;
    discountAmount: number;
    netPayable: number;
    totalPaid: number;
    remainingDues: number;
    overdueDues: number;
    status: "paid" | "partial" | "unpaid" | "overdue";
    nextDueDate: string | null;
    installments: {
      head_id: string;
      name: string;
      periodName: string;
      dueDate: string;
      amount: number;
      allocatedPaid: number;
      remainingDue: number;
      status: "paid" | "partial" | "unpaid";
      isOverdue: boolean;
    }[];
  };
  payments: {
    _id: string;
    receiptNo: string;
    amountPaid: number;
    paymentDate: string;
    paymentMode: string;
    transactionRef?: string;
    allocatedBreakdown: {
      feeHeadName: string;
      amountAllocated: number;
      periodName?: string;
    }[];
    collectedByName?: string;
    remarks?: string;
    status: "completed" | "void";
  }[];
  feeHeads: {
    head_id: string;
    name: string;
    amount: number;
    frequency: string;
  }[];
}

export async function getStudentFeeDetailsService(
  sessionId: string,
  studentId: string
): Promise<StudentFeeDetailsResponse> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const studentObjId = new mongoose.Types.ObjectId(studentId);

  const [sessionDoc, studentDoc, enrollmentDoc] = await Promise.all([
    Session.findById(sessionObjId).select("_id name startDate endDate").lean(),
    StudentModel.findById(studentObjId).select("name fatherName mobileNumber serialNumber").lean(),
    ClassStudentRelationModel.findOne({
      student_id: studentObjId,
      session_id: sessionObjId,
    })
      .populate("class_id", "_id class_name")
      .lean(),
  ]);

  if (!sessionDoc) {
    throw new AppError("Academic session not found", HttpStatus.NOT_FOUND);
  }
  if (!studentDoc) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }
  if (!enrollmentDoc) {
    throw new AppError("Student is not enrolled in the selected session", HttpStatus.BAD_REQUEST);
  }

  const classObj = enrollmentDoc.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
  const classIdStr = classObj?._id ? classObj._id.toString() : String(enrollmentDoc.class_id || "");
  const className = classObj?.class_name || "Unassigned";

  // Find fee structure for this class and session
  const feeStructure = await FeeStructureModel.findOne({
    session_id: sessionId,
    class_ids: classIdStr,
  }).lean();

  const [concessionDoc, paymentsList] = await Promise.all([
    StudentFeeCustomizationModel.findOne({
      student_id: studentId,
      session_id: sessionId,
    }).lean(),
    FeePaymentModel.find({
      student_id: studentId,
      session_id: sessionId,
    })
      .populate("collectedBy", "name")
      .sort({ paymentDate: -1, createdAt: -1 })
      .lean<FeePaymentDocument[]>(),
  ]);

  const sessionStartDate = (sessionDoc as unknown as { startDate: Date }).startDate || new Date();
  const feeHeads = feeStructure?.fee_heads || [];
  const concession = concessionDoc
    ? {
        discountType: concessionDoc.discountType,
        discountValue: concessionDoc.discountValue,
        reason: concessionDoc.reason,
        exemptedHeadIds: concessionDoc.exemptedHeadIds?.map(id => id.toString()),
        customHeadAmounts: concessionDoc.customHeadAmounts?.map(c => ({
          head_id: c.head_id.toString(),
          amount: c.amount,
        })),
      }
    : null;

  const validPayments = paymentsList.filter((p) => p.status === "completed");
  const accountSummary = evaluateStudentFeeAccount(
    sessionStartDate,
    feeHeads,
    validPayments.map((p) => ({
      amountPaid: p.amountPaid,
      paymentDate: new Date(p.paymentDate),
    })),
    concession
  );

  return {
    student: {
      _id: studentDoc._id.toString(),
      name: studentDoc.name,
      fatherName: studentDoc.fatherName || "",
      mobileNumber: studentDoc.mobileNumber,
      serialNumber: studentDoc.serialNumber,
      rollnumber: enrollmentDoc.rollnumber || "—",
      class_id: classIdStr,
      class_name: className,
    },
    structureName: feeStructure?.name || "No Plan Configured",
    concession: concessionDoc
      ? {
          discountType: concessionDoc.discountType,
          discountValue: concessionDoc.discountValue,
          reason: concessionDoc.reason,
          exemptedHeadIds: concessionDoc.exemptedHeadIds?.map(id => id.toString()),
          customHeadAmounts: concessionDoc.customHeadAmounts?.map(c => ({
            head_id: c.head_id.toString(),
            amount: c.amount,
          })),
        }
      : null,
    summary: {
      ...accountSummary,
      nextDueDate: accountSummary.nextDueDate
        ? accountSummary.nextDueDate.toISOString().split("T")[0]
        : null,
      installments: accountSummary.installments.map((inst) => ({
        ...inst,
        dueDate: inst.dueDate instanceof Date ? inst.dueDate.toISOString().split("T")[0] : String(inst.dueDate),
      })),
    },
    payments: paymentsList.map((p) => {
      const staffUser = p.collectedBy as unknown as { name?: string } | undefined;
      return {
        _id: (p._id as Types.ObjectId).toString(),
        receiptNo: p.receiptNo,
        amountPaid: p.amountPaid,
        paymentDate: new Date(p.paymentDate).toISOString().split("T")[0],
        paymentMode: p.paymentMode,
        transactionRef: p.transactionRef,
        allocatedBreakdown: (p.allocatedBreakdown || []).map((b) => ({
          feeHeadName: b.feeHeadName,
          amountAllocated: b.amountAllocated,
          periodName: b.periodName,
        })),
        collectedByName: staffUser?.name || "School Administrator",
        remarks: p.remarks,
        status: p.status,
      };
    }),
    feeHeads: feeHeads.map(h => ({
      head_id: h.head_id.toString(),
      name: h.name,
      amount: h.amount,
      frequency: h.frequency,
    })),
  };
}
