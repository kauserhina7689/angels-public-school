import mongoose, { Types } from "mongoose";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { Session } from "@/server/DB/models/session";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";
import { FeePaymentModel, FeeAllocatedItem } from "@/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "@/server/DB/models/StudentFeeCustomization";
import { UserModel } from "@/server/DB/models/User";
import { CollectFeeInput } from "@/server/validators/fees.validator";
import { evaluateStudentFeeAccount, calculateNewPaymentAllocation } from "./fee-allocation-engine";
import { AppError, HttpStatus } from "@/server/http/errors";

async function generateNextReceiptNumber(sessionId: string): Promise<string> {
  const sessionDoc = await Session.findById(sessionId).select("name").lean();
  const sessionName = (sessionDoc as unknown as { name?: string })?.name;
  const sessionYear = sessionName?.split("-")[0] || new Date().getFullYear().toString();

  const totalCount = await FeePaymentModel.countDocuments({ session_id: sessionId });
  const seq = (totalCount + 1).toString().padStart(5, "0");
  return `REC-${sessionYear}-${seq}`;
}

export interface CollectFeeReceiptResult {
  receiptNo: string;
  paymentDate: string;
  amountPaid: number;
  paymentMode: string;
  transactionRef?: string;
  student: {
    _id: string;
    name: string;
    fatherName: string;
    rollnumber: string;
    class_name: string;
    serialNumber: number;
  };
  allocatedBreakdown: FeeAllocatedItem[];
  previousTotalPaid: number;
  newTotalPaid: number;
  netPayable: number;
  remainingDues: number;
  collectedByName: string;
  remarks?: string;
}

export async function collectFeeService(
  sessionId: string,
  collectedByUserId: string,
  input: CollectFeeInput
): Promise<CollectFeeReceiptResult> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const studentObjId = new mongoose.Types.ObjectId(input.studentId);

  const [sessionDoc, studentDoc, enrollmentDoc, staffUser] = await Promise.all([
    Session.findById(sessionObjId).select("_id name startDate").lean(),
    StudentModel.findById(studentObjId).select("name fatherName serialNumber").lean(),
    ClassStudentRelationModel.findOne({
      student_id: studentObjId,
      session_id: sessionObjId,
    })
      .populate("class_id", "_id class_name")
      .lean(),
    UserModel.findById(collectedByUserId).select("name").lean(),
  ]);

  if (!sessionDoc) throw new AppError("Session not found", HttpStatus.NOT_FOUND);
  if (!studentDoc) throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  if (!enrollmentDoc) {
    throw new AppError("Student is not enrolled in the selected session", HttpStatus.BAD_REQUEST);
  }

  const classObj = enrollmentDoc.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
  const classIdStr = classObj?._id ? classObj._id.toString() : String(enrollmentDoc.class_id || "");
  const className = classObj?.class_name || "Unassigned";

  // Fee Structure
  const feeStructure = await FeeStructureModel.findOne({
    session_id: sessionId,
    class_ids: classIdStr,
  }).lean();

  if (!feeStructure) {
    throw new AppError(
      `No fee structure configured for class ${className}. Please create a fee structure first.`,
      HttpStatus.BAD_REQUEST
    );
  }

  const [concessionDoc, pastPayments] = await Promise.all([
    StudentFeeCustomizationModel.findOne({
      student_id: input.studentId,
      session_id: sessionId,
    }).lean(),
    FeePaymentModel.find({
      student_id: input.studentId,
      session_id: sessionId,
      status: "completed",
    }).lean(),
  ]);

  const sessionStartDate = (sessionDoc as unknown as { startDate: Date }).startDate || new Date();
  const feeHeads = feeStructure.fee_heads || [];
  const concession = concessionDoc
    ? { discountType: concessionDoc.discountType, discountValue: concessionDoc.discountValue }
    : null;

  const currentSummary = evaluateStudentFeeAccount(
    sessionStartDate,
    feeHeads,
    pastPayments.map((p) => ({ amountPaid: p.amountPaid, paymentDate: new Date(p.paymentDate) })),
    concession
  );

  // Compute allocated breakdown
  let finalAllocation: FeeAllocatedItem[] = [];
  if (input.customAllocations && input.customAllocations.length > 0) {
    finalAllocation = input.customAllocations.map((a) => ({
      head_id: a.head_id,
      feeHeadName: a.feeHeadName,
      amountAllocated: a.amountAllocated,
      periodName: a.periodName,
      isFullySettled: false,
    }));
  } else {
    finalAllocation = calculateNewPaymentAllocation(currentSummary, input.amount);
  }

  const receiptNo = await generateNextReceiptNumber(sessionId);
  const paymentDateObj = new Date(input.paymentDate);

  const paymentDoc = await FeePaymentModel.create({
    receiptNo,
    student_id: studentObjId,
    class_id: new mongoose.Types.ObjectId(classIdStr),
    session_id: sessionObjId,
    amountPaid: input.amount,
    paymentDate: paymentDateObj,
    paymentMode: input.paymentMode,
    transactionRef: input.transactionRef,
    allocatedBreakdown: finalAllocation,
    collectedBy: new mongoose.Types.ObjectId(collectedByUserId),
    remarks: input.remarks,
    status: "completed",
  });

  const previousTotalPaid = currentSummary.totalPaid;
  const newTotalPaid = previousTotalPaid + input.amount;
  const remainingDues = Math.max(0, currentSummary.netPayable - newTotalPaid);

  return {
    receiptNo: paymentDoc.receiptNo,
    paymentDate: paymentDateObj.toISOString().split("T")[0],
    amountPaid: input.amount,
    paymentMode: input.paymentMode,
    transactionRef: input.transactionRef,
    student: {
      _id: studentDoc._id.toString(),
      name: studentDoc.name,
      fatherName: studentDoc.fatherName || "",
      rollnumber: enrollmentDoc.rollnumber || "—",
      class_name: className,
      serialNumber: studentDoc.serialNumber,
    },
    allocatedBreakdown: finalAllocation,
    previousTotalPaid,
    newTotalPaid,
    netPayable: currentSummary.netPayable,
    remainingDues,
    collectedByName: staffUser?.name || "School Administrator",
    remarks: input.remarks,
  };
}
