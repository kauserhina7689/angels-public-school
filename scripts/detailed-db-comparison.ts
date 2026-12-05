import mongoose from "mongoose";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://friendscircle7861:JCWdQrUFi4vPpxVH@cluster0.tgqht9x.mongodb.net/APS?retryWrites=true&w=majority&appName=Cluster0";

async function compare() {
  const conn = await mongoose.createConnection(MONGO_URI).asPromise();
  const db = conn.db;
  if (!db) throw new Error("No database handle");

  const collections = await db.listCollections().toArray();
  const colNames = collections.map((c) => c.name);

  const report: any = {
    collectionsCount: {},
    schemaChecks: {},
    potentialIssues: [],
  };

  for (const name of colNames) {
    const count = await db.collection(name).countDocuments();
    report.collectionsCount[name] = count;
  }

  // 1. Users Check
  if (colNames.includes("users")) {
    const users = await db.collection("users").find({}).toArray();
    const hasPasswordHash = users.filter((u) => u.passwordHash).length;
    const hasPlainOrOldPassword = users.filter((u) => u.password).length;
    const roles = Array.from(new Set(users.map((u) => u.role)));

    report.schemaChecks.users = {
      total: users.length,
      roles,
      usersWithPasswordHash: hasPasswordHash,
      usersWithOldPasswordField: hasPlainOrOldPassword,
      sampleUser: users[0]
        ? {
            name: users[0].name,
            mobileNumber: users[0].mobileNumber,
            mobileNumberType: typeof users[0].mobileNumber,
            role: users[0].role,
            isActive: users[0].isActive,
            fields: Object.keys(users[0]),
          }
        : null,
    };

    if (hasPlainOrOldPassword > 0 && hasPasswordHash === 0) {
      report.potentialIssues.push({
        collection: "users",
        issue: "Users have 'password' field instead of 'passwordHash'.",
      });
    }
  }

  // 2. Legacy Admins Check
  if (colNames.includes("admins")) {
    const adminCount = await db.collection("admins").countDocuments();
    report.schemaChecks.admins = { legacyAdminCount: adminCount };
  }

  // 3. Students Check
  if (colNames.includes("students")) {
    const studentsCount = await db.collection("students").countDocuments();
    const sampleStudent = await db.collection("students").findOne({});
    const studentsWithoutSession = await db
      .collection("students")
      .countDocuments({ session: { $exists: false }, sessions: { $exists: false } });

    report.schemaChecks.students = {
      total: studentsCount,
      studentsWithoutSession,
      sampleStudentFields: sampleStudent ? Object.keys(sampleStudent) : [],
      sampleStudent: sampleStudent
        ? {
            name: sampleStudent.name,
            fatherName: sampleStudent.fatherName,
            phoneNumber: sampleStudent.phoneNumber,
            phoneNumberType: typeof sampleStudent.phoneNumber,
            session: sampleStudent.session,
            sessions: sampleStudent.sessions,
          }
        : null,
    };
  }

  // 4. Classes Check
  if (colNames.includes("classes")) {
    const classes = await db.collection("classes").find({}).toArray();
    report.schemaChecks.classes = {
      total: classes.length,
      sampleClasses: classes.slice(0, 3).map((c) => ({
        _id: c._id,
        class_name: c.class_name,
        session: c.session,
        studentsCount: c.students?.length || 0,
        subjectsCount: c.subjects?.length || 0,
      })),
    };
  }

  // 5. Sessions Check
  if (colNames.includes("sessions")) {
    const sessions = await db.collection("sessions").find({}).toArray();
    report.schemaChecks.sessions = {
      total: sessions.length,
      sessionsList: sessions.map((s) => ({
        _id: s._id,
        name: s.name,
        startDate: s.startDate,
        endDate: s.endDate,
      })),
    };
  }

  // 6. Fees Check
  report.schemaChecks.fees = {
    feeStructures: colNames.includes("feestructures")
      ? await db.collection("feestructures").countDocuments()
      : 0,
    feePayments: colNames.includes("feepayments")
      ? await db.collection("feepayments").countDocuments()
      : 0,
    studentFeeCustomizations: colNames.includes("studentfeecustomizations")
      ? await db.collection("studentfeecustomizations").countDocuments()
      : 0,
  };

  // 7. Marks & Attendance & Relations
  report.schemaChecks.dataVolume = {
    marks: colNames.includes("marks") ? await db.collection("marks").countDocuments() : 0,
    attendances: colNames.includes("attendances")
      ? await db.collection("attendances").countDocuments()
      : 0,
    classStudentRelations: colNames.includes("classstudentrelations")
      ? await db.collection("classstudentrelations").countDocuments()
      : 0,
    assignments: colNames.includes("assignments")
      ? await db.collection("assignments").countDocuments()
      : 0,
    holidays: colNames.includes("holidays")
      ? await db.collection("holidays").countDocuments()
      : 0,
    announcements: colNames.includes("announcements")
      ? await db.collection("announcements").countDocuments()
      : 0,
  };

  console.log("=== COMPREHENSIVE AUDIT REPORT ===");
  console.log(JSON.stringify(report, null, 2));

  await conn.close();
}

compare().catch(console.error);
