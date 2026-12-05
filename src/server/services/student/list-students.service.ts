import mongoose, { Types, FilterQuery } from "mongoose";
import { StudentModel, StudentDocument } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { studentType } from "@/types/school";

export interface StudentListItem {
  _id: string;
  name: string;
  fatherName: string;
  motherName: string;
  address: string;
  mobileNumber: number;
  adhaarNumber: number;
  serialNumber: number;
  bloodGroup: studentType["bloodGroup"];
  dob: Date;
  image_url: string;
  image_public_id: string;
  class_id: string;
  class_name: string;
  rollnumber: string;
  isEnrolledInCurrentSession: boolean;
}

export interface ListStudentsQuery {
  sessionId: string;
  page?: number;
  limit?: number;
  search?: string;
  classId?: string;
  bloodGroup?: string;
  academicStatus?: string;
  sortBy?: "roll" | "name" | "serial";
  sortOrder?: "asc" | "desc";
}

export interface ListStudentsResponse {
  students: StudentListItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
}

export async function listStudentsService(
  query: ListStudentsQuery
): Promise<ListStudentsResponse> {
  const {
    sessionId,
    page = 1,
    limit = 10,
    search,
    classId,
    bloodGroup,
    academicStatus,
    sortBy = "serial",
    sortOrder = "asc",
  } = query;

  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  // 1. Build Student filter
  const studentFilter: FilterQuery<StudentDocument> = {};
  
  if (academicStatus === "active") {
    // Legacy students might not have this field, so they shouldn't be excluded
    studentFilter.academicStatus = { $nin: ["passed_out", "left_school"] };
  } else if (academicStatus && academicStatus !== "all") {
    studentFilter.academicStatus = academicStatus;
  } else if (!academicStatus) {
    // Default backward compatibility
    studentFilter.academicStatus = { $nin: ["passed_out", "left_school"] };
  }

  if (bloodGroup && bloodGroup !== "All") {
    studentFilter.bloodGroup = bloodGroup as studentType["bloodGroup"];
  }

  // If filtered by specific class, look up student IDs in junction
  if (classId && classId !== "all" && Types.ObjectId.isValid(classId)) {
    const classRelations = await ClassStudentRelationModel.find({
      session_id: sessionObjId,
      class_id: new mongoose.Types.ObjectId(classId),
    })
      .select("student_id")
      .lean();

    const classStudentIds = classRelations.map((r) => r.student_id);
    studentFilter._id = { $in: classStudentIds };
  }

  // If search string provided
  if (search && search.trim()) {
    const trimmed = search.trim();
    const searchConditions: FilterQuery<StudentDocument>[] = [
      { name: { $regex: trimmed, $options: "i" } },
      { fatherName: { $regex: trimmed, $options: "i" } },
      { motherName: { $regex: trimmed, $options: "i" } },
    ];

    const parsedNum = Number(trimmed);
    if (!isNaN(parsedNum) && parsedNum > 0) {
      searchConditions.push({ serialNumber: parsedNum });
      searchConditions.push({ mobileNumber: parsedNum });
      searchConditions.push({ adhaarNumber: parsedNum });
    }

    // Also check roll numbers in junction for this session
    const rollRelations = await ClassStudentRelationModel.find({
      session_id: sessionObjId,
      rollnumber: { $regex: `^${trimmed}`, $options: "i" },
    })
      .select("student_id")
      .lean();

    if (rollRelations.length > 0) {
      searchConditions.push({
        _id: { $in: rollRelations.map((r) => r.student_id) },
      });
    }

    if (studentFilter._id) {
      // Intersect with existing class filter
      studentFilter.$and = [
        { _id: studentFilter._id },
        { $or: searchConditions },
      ];
      delete studentFilter._id;
    } else {
      studentFilter.$or = searchConditions;
    }
  }

  // 2. Determine Sort Stage & Direction
  const orderDirection = sortOrder === "desc" ? -1 : 1;
  const defaultRoll = sortOrder === "desc" ? -1 : 999999;

  let sortStage: Record<string, 1 | -1>;
  if (sortBy === "name") {
    sortStage = { name: orderDirection, serialNumber: orderDirection };
  } else if (sortBy === "serial") {
    sortStage = { serialNumber: orderDirection };
  } else {
    // default: "roll"
    sortStage = { rollNumInt: orderDirection, serialNumber: orderDirection };
  }

  // 3. Execute count and paginated query via aggregation pipeline
  const skip = (page - 1) * limit;

  const pipeline: mongoose.PipelineStage[] = [
    { $match: studentFilter },
    {
      $lookup: {
        from: "classstudentrelations",
        let: { studentId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$student_id", "$$studentId"] },
                  { $eq: ["$session_id", sessionObjId] },
                ],
              },
            },
          },
        ],
        as: "enrollment",
      },
    },
    {
      $unwind: {
        path: "$enrollment",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        rollNumInt: {
          $convert: {
            input: "$enrollment.rollnumber",
            to: "int",
            onError: defaultRoll,
            onNull: defaultRoll,
          },
        },
      },
    },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        data: [
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: "classes",
              localField: "enrollment.class_id",
              foreignField: "_id",
              as: "classDoc",
            },
          },
          {
            $unwind: {
              path: "$classDoc",
              preserveNullAndEmptyArrays: true,
            },
          },
        ],
      },
    },
  ];

  const [facetResult] = await StudentModel.aggregate(pipeline);
  const total = facetResult?.metadata?.[0]?.total || 0;
  const rawStudents = facetResult?.data || [];

  if (rawStudents.length === 0) {
    return {
      students: [],
      total,
      totalPages: Math.ceil(total / limit) || 1,
      page,
      limit,
    };
  }

  interface AggregatedStudentDoc extends Omit<StudentDocument, "_id"> {
    _id: Types.ObjectId;
    enrollment?: {
      class_id?: Types.ObjectId;
      rollnumber?: string;
    };
    classDoc?: {
      _id?: Types.ObjectId;
      class_name?: string;
    };
  }

  const formattedStudents: StudentListItem[] = (rawStudents as AggregatedStudentDoc[]).map((item) => {
    const studentId = item._id.toString();
    const hasEnrollment = !!item.enrollment;
    const classId = item.classDoc?._id
      ? item.classDoc._id.toString()
      : item.enrollment?.class_id
      ? item.enrollment.class_id.toString()
      : "";
    const className =
      item.classDoc?.class_name || (hasEnrollment ? "Class" : "Unassigned");
    const rollnumber = item.enrollment?.rollnumber || "—";

    return {
      _id: studentId,
      name: item.name,
      fatherName: item.fatherName || "",
      motherName: item.motherName || "",
      address: item.address || "",
      mobileNumber: item.mobileNumber,
      adhaarNumber: item.adhaarNumber,
      serialNumber: item.serialNumber,
      bloodGroup: item.bloodGroup,
      dob: item.dob,
      image_url: item.image_url || "",
      image_public_id: item.image_public_id || "",
      class_id: classId,
      class_name: className,
      rollnumber: rollnumber,
      isEnrolledInCurrentSession: hasEnrollment,
    };
  });

  return {
    students: formattedStudents,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    page,
    limit,
  };
}
