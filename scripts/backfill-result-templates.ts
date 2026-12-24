import mongoose from "mongoose";
import {
  CLASS_CATEGORIES,
  DEFAULT_RESULT_COLUMNS,
  DEFAULT_RESULT_RULES,
  GRADING_SCALE,
  LEGACY_PRE_PRIMARY_EXAMS,
  LEGACY_STANDARD_EXAMS,
  ResultTemplateExam,
} from "../src/config/exams.config";

const APPLY = process.argv.includes("--apply");
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI environment variable is required. Refusing to run without explicit env config.");
  process.exit(1);
}

const maskedUri = MONGO_URI.replace(/:([^:@]+)@/, ":****@");

async function main() {
  console.log("===============================================================");
  console.log(`📋 BACKFILL: Session-Scoped Result Templates (${APPLY ? "APPLY MODE" : "DRY-RUN"})`);
  console.log("===============================================================");
  console.log("Database:", maskedUri);

  const conn = await mongoose.createConnection(MONGO_URI!).asPromise();
  const db = conn.db;
  if (!db) throw new Error("No database handle returned");

  const sessionsCol = db.collection("sessions");
  const templatesCol = db.collection("resulttemplates");
  const classesCol = db.collection("classes");
  const marksCol = db.collection("marks");

  const sessions = await sessionsCol.find({}).sort({ startDate: 1 }).toArray();
  const classes = await classesCol.find({}).toArray();

  console.log(`\nFound ${sessions.length} session(s) and ${classes.length} class(es).\n`);

  let templatesCreated = 0;
  let templatesExisting = 0;
  let classesLinked = 0;
  let classesAlreadyLinked = 0;

  // Map: `${sessionId}:${code}` -> template ObjectId
  const templateIdBySessionCode = new Map<string, mongoose.Types.ObjectId>();
  // Map: templateId string -> Set<examKey> and examMaxByKey
  const templateExamsById = new Map<string, Map<string, number>>();

  const registerTemplate = (
    tplId: mongoose.Types.ObjectId,
    sessionId: string,
    code: string,
    exams: ResultTemplateExam[]
  ) => {
    templateIdBySessionCode.set(`${sessionId}:${code}`, tplId);
    templateExamsById.set(tplId.toString(), new Map(exams.map((e) => [e.key, e.maxMarks])));
  };

  // Step 1: Upsert Standard & Pre-Primary templates per session (idempotent via $setOnInsert)
  for (const session of sessions) {
    const sessionId = session._id as mongoose.Types.ObjectId;
    const sessionIdStr = sessionId.toString();

    const definitions = [
      {
        code: "standard",
        name: "Standard Format",
        isDefault: true,
        exams: LEGACY_STANDARD_EXAMS.map((e) => ({ ...e })),
      },
      {
        code: "pre_primary",
        name: "Pre-Primary Format",
        isDefault: false,
        exams: LEGACY_PRE_PRIMARY_EXAMS.map((e) => ({ ...e })),
      },
    ];

    for (const def of definitions) {
      const existing = await templatesCol.findOne({ session: sessionId, code: def.code });
      if (existing) {
        templatesExisting += 1;
        registerTemplate(
          existing._id as mongoose.Types.ObjectId,
          sessionIdStr,
          def.code,
          (existing.exams || []) as ResultTemplateExam[]
        );
        console.log(`  [exists] Session ${session.name} -> ${def.name} (${def.code})`);
      } else {
        templatesCreated += 1;
        const placeholderId = new mongoose.Types.ObjectId();
        if (APPLY) {
          const res = await templatesCol.findOneAndUpdate(
            { session: sessionId, code: def.code },
            {
              $setOnInsert: {
                _id: placeholderId,
                session: sessionId,
                code: def.code,
                name: def.name,
                isDefault: def.isDefault,
                exams: def.exams,
                columns: { ...DEFAULT_RESULT_COLUMNS },
                rules: {
                  ...DEFAULT_RESULT_RULES,
                  gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
                },
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            },
            { upsert: true, returnDocument: "after" }
          );
          const actualId = (res?._id ?? placeholderId) as mongoose.Types.ObjectId;
          registerTemplate(actualId, sessionIdStr, def.code, def.exams);
          console.log(`  [created] Session ${session.name} -> ${def.name} (${actualId})`);
        } else {
          registerTemplate(placeholderId, sessionIdStr, def.code, def.exams);
          console.log(`  [dry-run create] Session ${session.name} -> ${def.name} (${def.code})`);
        }
      }
    }
  }

  // Step 2: Link classes missing resultTemplateId
  console.log("\nLinking classes to session result templates...");
  const classTemplateMap = new Map<string, mongoose.Types.ObjectId>();
  const classById = new Map<string, (typeof classes)[number]>();

  for (const cls of classes) {
    const classIdStr = cls._id.toString();
    classById.set(classIdStr, cls);

    if (cls.resultTemplateId) {
      classesAlreadyLinked += 1;
      classTemplateMap.set(classIdStr, cls.resultTemplateId as mongoose.Types.ObjectId);
      continue;
    }

    const sessionIdStr = cls.session?.toString();
    const code = cls.category === CLASS_CATEGORIES.PRE_PRIMARY ? "pre_primary" : "standard";
    const targetTplId = sessionIdStr ? templateIdBySessionCode.get(`${sessionIdStr}:${code}`) : undefined;

    if (!targetTplId) {
      console.warn(`  [warn] Class "${cls.class_name}" (${classIdStr}) has no matching session template.`);
      continue;
    }

    classesLinked += 1;
    classTemplateMap.set(classIdStr, targetTplId);

    if (APPLY) {
      await classesCol.updateOne(
        { _id: cls._id },
        { $set: { resultTemplateId: targetTplId, updatedAt: new Date() } }
      );
      console.log(`  [linked] ${cls.class_name} (${cls.category || "Standard"}) -> ${code}`);
    } else {
      console.log(`  [dry-run link] ${cls.class_name} (${cls.category || "Standard"}) -> ${code}`);
    }
  }

  // Step 3: Integrity audit & repair legacy max<=0 Marks documents
  console.log("\nAuditing existing Marks documents...");
  const totalMarks = await marksCol.countDocuments();
  let unknownExamCount = 0;
  let maxMismatchCount = 0;
  let zeroMaxCount = 0;
  let obtainedOverMaxCount = 0;
  const anomalySamples: string[] = [];
  const zeroMaxOps: mongoose.AnyBulkWriteOperation[] = [];

  const cursor = marksCol.find(
    {},
    { projection: { class_id: 1, subject_id: 1, examType: 1, max: 1, obtained: 1, absent: 1 } }
  );
  for await (const mark of cursor) {
    const classIdStr = mark.class_id?.toString();
    const tplId = classIdStr ? classTemplateMap.get(classIdStr) : undefined;
    const examMaxMap = tplId ? templateExamsById.get(tplId.toString()) : undefined;

    if (!examMaxMap) continue;

    if (!examMaxMap.has(mark.examType)) {
      unknownExamCount += 1;
      if (anomalySamples.length < 15) {
        const clsName = classById.get(classIdStr!)?.class_name ?? classIdStr;
        anomalySamples.push(`UNKNOWN_EXAM class=${clsName} examType=${mark.examType} markId=${mark._id}`);
      }
      continue;
    }

    const expectedMax = examMaxMap.get(mark.examType)!;
    const isZeroOrInvalidMax = typeof mark.max !== "number" || mark.max <= 0;

    if (isZeroOrInvalidMax) {
      zeroMaxCount += 1;
      zeroMaxOps.push({
        updateOne: {
          filter: { _id: mark._id },
          update: { $set: { max: expectedMax } },
        },
      });
    } else if (mark.max !== expectedMax) {
      maxMismatchCount += 1;
      if (anomalySamples.length < 15) {
        const clsName = classById.get(classIdStr!)?.class_name ?? classIdStr;
        anomalySamples.push(
          `MAX_MISMATCH class=${clsName} exam=${mark.examType} storedMax=${mark.max} templateMax=${expectedMax}`
        );
      }
    }

    if (!mark.absent && typeof mark.obtained === "number" && mark.obtained > expectedMax) {
      obtainedOverMaxCount += 1;
      if (anomalySamples.length < 15) {
        const clsName = classById.get(classIdStr!)?.class_name ?? classIdStr;
        anomalySamples.push(
          `OBTAINED_GT_MAX class=${clsName} exam=${mark.examType} obtained=${mark.obtained} templateMax=${expectedMax}`
        );
      }
    }
  }

  let zeroMaxRepaired = 0;
  if (APPLY && zeroMaxOps.length > 0) {
    const bulkRes = await marksCol.bulkWrite(zeroMaxOps, { ordered: false });
    zeroMaxRepaired = bulkRes.modifiedCount;
  }

  console.log("\n===============================================================");
  console.log(`📊 SUMMARY (${APPLY ? "APPLIED" : "DRY-RUN — re-run with --apply to write"})`);
  console.log("===============================================================");
  console.log(`Sessions processed:      ${sessions.length}`);
  console.log(`Templates created:       ${templatesCreated}`);
  console.log(`Templates already exist: ${templatesExisting}`);
  console.log(`Classes linked:          ${classesLinked}`);
  console.log(`Classes already linked:  ${classesAlreadyLinked}`);
  console.log(`Total Marks audited:     ${totalMarks}`);
  console.log(`  - Unknown examType:    ${unknownExamCount}`);
  console.log(`  - Legacy max<=0:       ${zeroMaxCount}${APPLY ? ` (repaired: ${zeroMaxRepaired})` : " (will repair on --apply)"}`);
  console.log(`  - Other max mismatch:  ${maxMismatchCount}`);
  console.log(`  - Obtained > tpl max:  ${obtainedOverMaxCount}`);

  if (anomalySamples.length > 0) {
    console.log("\nSample Audit Findings (first 15):");
    anomalySamples.forEach((line) => console.log(`  - ${line}`));
  }

  await conn.close();
}

main().catch((err) => {
  console.error("❌ Backfill failed:", err);
  process.exit(1);
});
