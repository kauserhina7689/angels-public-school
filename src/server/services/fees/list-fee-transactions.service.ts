import { Types, FilterQuery } from "mongoose";
import { FeePaymentModel, FeePaymentDocument } from "@/server/DB/models/FeePayment";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";

export interface ListFeeTransactionsQuery {
  sessionId: string;
  classId?: string;
  studentId?: string;
  paymentMode?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface FeeTransactionItem {
  _id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  rollnumber?: string;
  className: string;
  amountPaid: number;
  paymentDate: string;
  paymentMode: string;
  transactionRef?: string;
  collectedByName: string;
  remarks?: string;
  status: "completed" | "void";
  voidReason?: string;
  allocatedBreakdown: {
    head_id?: string;
    feeHeadName: string;
    amountAllocated: number;
    periodName?: string;
  }[];
  createdAt: string;
}

export interface ListFeeTransactionsResponse {
  transactions: FeeTransactionItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  totalCollected: number;
}

export async function listFeeTransactionsService(
  query: ListFeeTransactionsQuery
): Promise<ListFeeTransactionsResponse> {
  const {
    sessionId,
    classId,
    studentId,
    paymentMode,
    status,
    startDate,
    endDate,
    search,
    page = 1,
    limit = 20,
  } = query;

  const filter: FilterQuery<FeePaymentDocument> = {
    session_id: new Types.ObjectId(sessionId),
  };

  if (classId) {
    filter.class_id = new Types.ObjectId(classId);
  }

  if (studentId) {
    filter.student_id = new Types.ObjectId(studentId);
  }

  if (paymentMode) {
    filter.paymentMode = paymentMode;
  }

  if (status) {
    filter.status = status;
  }

  if (startDate || endDate) {
    filter.paymentDate = {};
    if (startDate) {
      filter.paymentDate.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.paymentDate.$lte = end;
    }
  }

  // If search query is present and not an exact receipt match, search students
  if (search && search.trim()) {
    const trimmed = search.trim();
    if (trimmed.toUpperCase().startsWith("REC-") || /^REC/i.test(trimmed)) {
      filter.receiptNo = { $regex: trimmed, $options: "i" };
    } else {
      // Search by student name only (rollnumber lives in classstudentrelations, not student doc)
      const matchingStudents = await StudentModel.find({
        name: { $regex: trimmed, $options: "i" },
      })
        .select("_id")
        .lean();

      const matchedIds = matchingStudents.map((s) => s._id);
      filter.student_id = { $in: matchedIds };
    }
  }

  const skip = (page - 1) * limit;

  const [transactions, total, aggregateTotal] = await Promise.all([
    FeePaymentModel.find(filter)
      .populate("student_id", "name serialNumber")
      .populate("class_id", "class_name")
      .populate("collectedBy", "name")
      .sort({ paymentDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FeePaymentModel.countDocuments(filter),
    FeePaymentModel.aggregate([
      { $match: { ...filter, status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amountPaid" } } },
    ]),
  ]);

  const totalCollected = aggregateTotal[0]?.total || 0;

  // Fetch rollnumbers from junction table for all students in these transactions
  const txStudentIds = [
    ...new Set(
      transactions
        .map((t) => {
          const s = (t as unknown as { student_id?: { _id?: Types.ObjectId } }).student_id;
          return s?._id?.toString();
        })
        .filter(Boolean) as string[]
    ),
  ];

  const junctionRollnumbers = await ClassStudentRelationModel.find({
    student_id: { $in: txStudentIds.map((id) => new Types.ObjectId(id)) },
    session_id: new Types.ObjectId(sessionId),
  })
    .select("student_id rollnumber")
    .lean();

  const rollnumberByStudentId = new Map<string, string>();
  for (const jr of junctionRollnumbers) {
    rollnumberByStudentId.set(jr.student_id.toString(), jr.rollnumber);
  }

  const formattedTransactions: FeeTransactionItem[] = transactions.map((t) => {
    const raw = t as unknown as FeePaymentDocument & {
      student_id?: {
        _id: Types.ObjectId;
        name: string;
        serialNumber: number;
      };
      class_id?: { _id: Types.ObjectId; class_name: string };
      collectedBy?: { _id: Types.ObjectId; name: string };
    };

    const studentIdStr = raw.student_id?._id?.toString() || "";

    return {
      _id: (raw._id as Types.ObjectId).toString(),
      receiptNo: raw.receiptNo,
      studentId: studentIdStr,
      studentName: raw.student_id?.name || "Unknown",
      rollnumber: rollnumberByStudentId.get(studentIdStr) || undefined,
      className: raw.class_id?.class_name || "Unassigned",
      amountPaid: raw.amountPaid,
      paymentDate: new Date(raw.paymentDate).toISOString().split("T")[0],
      paymentMode: raw.paymentMode,
      transactionRef: raw.transactionRef,
      collectedByName: raw.collectedBy?.name || "Staff",
      remarks: raw.remarks,
      status: raw.status,
      voidReason: raw.voidReason,
      allocatedBreakdown: (raw.allocatedBreakdown || []).map((b) => ({
        head_id: b.head_id,
        feeHeadName: b.feeHeadName,
        amountAllocated: b.amountAllocated,
        periodName: b.periodName,
      })),
      createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
    };
  });

  return {
    transactions: formattedTransactions,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    page,
    limit,
    totalCollected,
  };
}
