import mongoose from "mongoose";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://friendscircle7861:JCWdQrUFi4vPpxVH@cluster0.tgqht9x.mongodb.net/APS?retryWrites=true&w=majority&appName=Cluster0";

async function migrateToJunction() {
  console.log("===============================================================");
  console.log("🚀 MIGRATION: Populating ClassStudentRelation Junction Table");
  console.log("===============================================================");
  console.log("Connecting to Database:", MONGO_URI.replace(/:([^:@]+)@/, ":****@"));

  const conn = await mongoose.createConnection(MONGO_URI).asPromise();
  const db = conn.db;
  if (!db) throw new Error("No database handle");

  const studentsCol = db.collection("students");
  const relationsCol = db.collection("classstudentrelations");
  const classesCol = db.collection("classes");

  const [students, classes] = await Promise.all([
    studentsCol.find({}).toArray(),
    classesCol.find({}).toArray(),
  ]);

  console.log(`\nFound ${students.length} students and ${classes.length} classes in database.`);

  const bulkOps: any[] = [];
  let embeddedCount = 0;

  for (const student of students) {
    const studentId = student._id;
    const embeddedClasses = Array.isArray(student.classes) ? student.classes : [];

    for (const enr of embeddedClasses) {
      if (!enr.class_id || !enr.session_id) continue;

      const classObjId = new mongoose.Types.ObjectId(enr.class_id);
      const sessionObjId = new mongoose.Types.ObjectId(enr.session_id);
      const rollnumber = String(enr.rollnumber || student.serialNumber || "").trim();
      const enrolledVia = enr.enrolledVia || "admission";

      bulkOps.push({
        updateOne: {
          filter: {
            student_id: studentId,
            session_id: sessionObjId,
          },
          update: {
            $set: {
              student_id: studentId,
              class_id: classObjId,
              session_id: sessionObjId,
              rollnumber,
              enrolledVia,
              updatedAt: new Date(),
            },
            $setOnInsert: {
              createdAt: new Date(),
            },
          },
          upsert: true,
        },
      });
      embeddedCount++;
    }
  }

  // Also check classes collection for any student IDs from roster
  for (const cls of classes) {
    const classId = cls._id;
    const sessionId = cls.session;
    const roster = Array.isArray(cls.students) ? cls.students : [];

    if (!sessionId) continue;

    for (const stId of roster) {
      const studentObjId = new mongoose.Types.ObjectId(stId);
      bulkOps.push({
        updateOne: {
          filter: {
            student_id: studentObjId,
            session_id: new mongoose.Types.ObjectId(sessionId),
          },
          update: {
            $setOnInsert: {
              student_id: studentObjId,
              class_id: classId,
              session_id: new mongoose.Types.ObjectId(sessionId),
              rollnumber: "—",
              enrolledVia: "admission",
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          },
          upsert: true,
        },
      });
    }
  }

  console.log(`\nExecuting ${bulkOps.length} bulk operations...`);
  if (bulkOps.length > 0) {
    const BATCH_SIZE = 500;
    for (let i = 0; i < bulkOps.length; i += BATCH_SIZE) {
      const batch = bulkOps.slice(i, i + BATCH_SIZE);
      await relationsCol.bulkWrite(batch, { ordered: false });
    }
  }

  const finalRelationsCount = await relationsCol.countDocuments();

  console.log("\n------------------ MIGRATION RESULTS ------------------");
  console.log(`✓ Total Students Processed       : ${students.length}`);
  console.log(`✓ Total Bulk Upsert Ops          : ${bulkOps.length}`);
  console.log(`✓ Final Junction Records in DB   : ${finalRelationsCount}`);
  console.log("-------------------------------------------------------");

  // Sample check
  const sample = await relationsCol.find({}).limit(3).toArray();
  console.log("\nSample Junction Records:");
  console.log(JSON.stringify(sample, null, 2));

  await conn.close();
  console.log("\n🎉 Migration completed successfully!");
}

migrateToJunction().catch((err) => {
  console.error("Migration failed with error:", err);
  process.exit(1);
});
