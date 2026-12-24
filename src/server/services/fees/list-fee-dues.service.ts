import mongoose, { Types } from "mongoose";
import { StudentDocument } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { Session } from "@/server/DB/models/session";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";
import { FeePaymentModel } from "@/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "@/server/DB/models/StudentFeeCustomization";
import { evaluateStudentFeeAccount } from "./fee-allocation-engine";

export interface ListFeeDuesQuery {
  sessionId: string;
  classId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface StudentFeeDuesItem {
  studentId: string;
  name: string;
  fatherName: string;
  mobileNumber: number;
  serialNumber: number;
  rollnumber: string;
  classId: string;
  className: string;
  totalFee: number;
  totalPaid: number;
  dueAmount: number;
  currentlyOverdue: number;
  status: "paid" | "partial" | "unpaid";
  lastPaymentDate?: string;
}

export interface ListFeeDuesResponse {
  students: StudentFeeDuesItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  metrics: {
    totalExpected: number;
    totalCollected: number;
    totalDue: number;
    totalOverdue: number;
    paidStudentsCount: number;
    partialStudentsCount: number;
    unpaidStudentsCount: number;
  };
}

export async function listFeeDuesService(
  query: ListFeeDuesQuery
): Promise<ListFeeDuesResponse> {
  const { sessionId, classId, status, search, page = 1, limit = 20 } = query;

  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const sessionDoc = await Session.findById(sessionObjId).select("startDate").lean();
  const sessionStartDate = (sessionDoc as unknown as { startDate: Date })?.startDate || new Date();

  // Query filter for junction relations in this session
  const relationFilter: Record<string, unknown> = {
    session_id: sessionObjId,
  };
  if (classId && Types.ObjectId.isValid(classId)) {
    relationFilter.class_id = new mongoose.Types.ObjectId(classId);
  }

  const [relations, feeStructures, concessions, payments] = await Promise.all([
    ClassStudentRelationModel.find(relationFilter)
      .populate("student_id")
      .populate("class_id", "_id class_name")
      .lean(),
    FeeStructureModel.find({ session_id: sessionId }).lean(),
    StudentFeeCustomizationModel.find({ session_id: sessionId }).lean(),
    FeePaymentModel.find({ session_id: sessionId, status: "completed" })
      .select("student_id amountPaid paymentDate")
      .sort({ paymentDate: -1 })
      .lean(),
  ]);

  // Index fee structures by class_id
  const structureByClassId = new Map<string, typeof feeStructures[0]>();
  for (const fs of feeStructures) {
    for (const cid of fs.class_ids) {
      structureByClassId.set(cid.toString(), fs);
    }
  }

  // Index concessions by student_id
  const concessionByStudentId = new Map<string, typeof concessions[0]>();
  for (const c of concessions) {
    concessionByStudentId.set(c.student_id.toString(), c);
  }

  // Group payments by student_id
  const paymentsByStudentId = new Map<
    string,
    { amountPaid: number; paymentDate: Date }[]
  >();
  for (const p of payments) {
    const sId = p.student_id.toString();
    if (!paymentsByStudentId.has(sId)) paymentsByStudentId.set(sId, []);
    paymentsByStudentId.get(sId)!.push({
      amountPaid: p.amountPaid,
      paymentDate: new Date(p.paymentDate),
    });
  }

  let totalExpected = 0;
  let totalCollected = 0;
  let totalDue = 0;
  let totalOverdue = 0;
  let paidStudentsCount = 0;
  let partialStudentsCount = 0;
  let unpaidStudentsCount = 0;

  const allRows: StudentFeeDuesItem[] = [];

  for (const rel of relations) {
    const student = rel.student_id as unknown as StudentDocument;
    if (!student || student.academicStatus === "passed_out" || student.academicStatus === "left_school") {
      continue;
    }

    const classObj = rel.class_id as unknown as { _id: Types.ObjectId; class_name: string } | undefined;
    const classIdStr = classObj?._id ? classObj._id.toString() : String(rel.class_id || "");
    const className = classObj?.class_name || "Unassigned";
    const studentIdStr = (student._id as Types.ObjectId).toString();

    // Check search term filter
    if (search && search.trim()) {
      const trimmed = search.trim().toLowerCase();
      const matchName = student.name?.toLowerCase().includes(trimmed);
      const matchRoll = rel.rollnumber?.toLowerCase().includes(trimmed);
      if (!matchName && !matchRoll) continue;
    }

    const structure = structureByClassId.get(classIdStr);
    const feeHeads = structure?.fee_heads || [];

    // Skip students whose class has no fee structure — they have no fee obligation yet
    if (feeHeads.length === 0) continue;

    const concessionDoc = concessionByStudentId.get(studentIdStr);
    const concession = concessionDoc
      ? {
          discountType: concessionDoc.discountType,
          discountValue: concessionDoc.discountValue,
          reason: concessionDoc.reason,
          exemptedHeadIds: concessionDoc.exemptedHeadIds?.map((id) => id.toString()),
          customHeadAmounts: concessionDoc.customHeadAmounts?.map((c) => ({
            head_id: c.head_id.toString(),
            amount: c.amount,
          })),
        }
      : null;

    const studentPayments = paymentsByStudentId.get(studentIdStr) || [];
    const evaluation = evaluateStudentFeeAccount(
      sessionStartDate,
      feeHeads,
      studentPayments,
      concession
    );

    totalExpected += evaluation.netPayable;
    totalCollected += evaluation.totalPaid;
    totalDue += evaluation.remainingDues;
    totalOverdue += evaluation.overdueDues;

    let itemStatus: "paid" | "partial" | "unpaid" = "unpaid";
    if (evaluation.remainingDues <= 0 && evaluation.netPayable > 0) {
      itemStatus = "paid";
      paidStudentsCount++;
    } else if (evaluation.totalPaid > 0) {
      itemStatus = "partial";
      partialStudentsCount++;
    } else {
      itemStatus = "unpaid";
      unpaidStudentsCount++;
    }

    const matchesStatus =
      !status ||
      status === "all" ||
      (status === "paid" && itemStatus === "paid") ||
      (status === "partial" && itemStatus === "partial") ||
      (status === "unpaid" && itemStatus === "unpaid") ||
      (status === "overdue" && evaluation.overdueDues > 0);

    if (matchesStatus) {
      const lastPay = studentPayments[0];
      allRows.push({
        studentId: studentIdStr,
        name: student.name,
        fatherName: student.fatherName || "",
        mobileNumber: student.mobileNumber,
        serialNumber: student.serialNumber,
        rollnumber: rel.rollnumber || "—",
        classId: classIdStr,
        className,
        totalFee: evaluation.netPayable,
        totalPaid: evaluation.totalPaid,
        dueAmount: evaluation.remainingDues,
        currentlyOverdue: evaluation.overdueDues,
        status: itemStatus,
        lastPaymentDate: lastPay
          ? new Date(lastPay.paymentDate).toISOString().split("T")[0]
          : undefined,
      });
    }
  }

  // Sort rows by serial number
  allRows.sort((a, b) => a.serialNumber - b.serialNumber);

  const total = allRows.length;
  const skip = (page - 1) * limit;
  const paginatedRows = allRows.slice(skip, skip + limit);

  return {
    students: paginatedRows,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    page,
    limit,
    metrics: {
      totalExpected,
      totalCollected,
      totalDue,
      totalOverdue,
      paidStudentsCount,
      partialStudentsCount,
      unpaidStudentsCount,
    },
  };
}
