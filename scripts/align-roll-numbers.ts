/**
 * Production Database Script: Align Class Roll Numbers to be Contiguous (1 to N)
 * 
 * Usage:
 *   # Audit mode (dry-run, no changes made):
 *   npx tsx scripts/align-roll-numbers.ts --dry-run
 * 
 *   # Apply fixes across all classes:
 *   npx tsx scripts/align-roll-numbers.ts --apply
 * 
 *   # Target a specific session or class:
 *   npx tsx scripts/align-roll-numbers.ts --session 2024-25 --apply
 *   npx tsx scripts/align-roll-numbers.ts --session 2024-25 --class "Class 8A" --apply
 * 
 *   # Choose sorting criteria before resequencing (roll | name | serial):
 *   npx tsx scripts/align-roll-numbers.ts --sort name --apply
 */

import fs from "fs";
import path from "path";
import mongoose, { Types } from "mongoose";

// Models
import { Session, ISession } from "../src/server/DB/models/session";
import { ClassModel, ClassDocument } from "../src/server/DB/models/Class";
import { StudentModel, StudentDocument } from "../src/server/DB/models/student";

// Parse CLI Arguments
const args = process.argv.slice(2);
const isApply = args.includes("--apply");
const isDryRun = args.includes("--dry-run") || !isApply;

function getArgValue(flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

const targetSessionFilter = getArgValue("--session");
const targetClassFilter = getArgValue("--class");
const sortPreference = (getArgValue("--sort") || "roll") as "roll" | "name" | "serial";

// Load MONGO_URI
function getMongoUri(): string {
  if (process.env.MONGO_URI) return process.env.MONGO_URI;

  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    const match = content.match(/MONGO_URI=(.+)/);
    if (match && match[1]) {
      return match[1].trim().replace(/^["']|["']$/g, "");
    }
  }

  throw new Error("MONGO_URI not found in environment or .env file.");
}

interface StudentRecord {
  _id: Types.ObjectId;
  name: string;
  serialNumber: number;
  currentRoll: string;
}

async function run() {
  const uri = getMongoUri();
  console.log("Connecting to database...");
  await mongoose.connect(uri);
  console.log("Connected successfully to MongoDB.");

  console.log("\n=======================================================");
  console.log("   CLASS ROLL NUMBER CONTIGUITY AUDIT & REPAIR SCRIPT   ");
  console.log("=======================================================");
  console.log(`Mode:            ${isApply ? "🔴 LIVE EXECUTION (--apply)" : "🟢 DRY RUN (Audit only)"}`);
  console.log(`Sort Strategy:   ${sortPreference.toUpperCase()}`);
  if (targetSessionFilter) console.log(`Session Filter:  ${targetSessionFilter}`);
  if (targetClassFilter) console.log(`Class Filter:    ${targetClassFilter}`);
  console.log("=======================================================\n");

  // Fetch all sessions
  const rawSessions = await Session.find().sort({ startDate: 1 }).lean();
  const sessions = rawSessions as unknown as Array<{ _id: Types.ObjectId; name: string }>;
  const filteredSessions = sessions.filter((s) => {
    if (!targetSessionFilter) return true;
    return (
      s._id.toString() === targetSessionFilter ||
      s.name.toLowerCase() === targetSessionFilter.toLowerCase()
    );
  });

  if (filteredSessions.length === 0) {
    console.log("No matching sessions found.");
    process.exit(0);
  }

  let totalClassesAudited = 0;
  let totalClassesWithIssues = 0;
  let totalStudentsRepaired = 0;

  for (const session of filteredSessions) {
    console.log(`\n-------------------------------------------------------`);
    console.log(`  ACADEMIC SESSION: ${session.name} (${session._id})`);
    console.log(`-------------------------------------------------------`);

    const classQuery: Record<string, unknown> = { session: session._id };
    if (targetClassFilter) {
      if (mongoose.Types.ObjectId.isValid(targetClassFilter)) {
        classQuery._id = targetClassFilter;
      } else {
        classQuery.class_name = new RegExp(`^${targetClassFilter}$`, "i");
      }
    }

    const classes = await ClassModel.find(classQuery).sort({ class_name: 1 }).lean();

    if (classes.length === 0) {
      console.log("  No classes found for this session filter.");
      continue;
    }

    for (const cls of classes) {
      totalClassesAudited++;

      // Find all students enrolled in this class for this session
      const rawStudents = await StudentModel.find({
        "classes.class_id": cls._id,
        "classes.session_id": session._id,
      })
        .select("_id name serialNumber classes")
        .lean();

      const students: StudentRecord[] = rawStudents.map((st) => {
        const raw = st as unknown as StudentDocument;
        const enrollment = raw.classes?.find(
          (c) =>
            (c.session_id as Types.ObjectId).toString() === (session._id as Types.ObjectId).toString() &&
            (c.class_id as Types.ObjectId).toString() === (cls._id as Types.ObjectId).toString()
        );
        return {
          _id: raw._id as Types.ObjectId,
          name: raw.name,
          serialNumber: raw.serialNumber,
          currentRoll: enrollment?.rollnumber?.trim() || "",
        };
      });

      const totalCount = students.length;

      if (totalCount === 0) {
        console.log(`  [EMPTY]  ${cls.class_name.padEnd(16)} (0 enrolled students)`);
        continue;
      }

      // Check current contiguity
      const rollCounts = new Map<string, number>();
      const numericRolls: number[] = [];
      let hasNonNumeric = false;

      for (const s of students) {
        const r = s.currentRoll;
        rollCounts.set(r, (rollCounts.get(r) || 0) + 1);

        const parsed = parseInt(r, 10);
        if (!isNaN(parsed) && String(parsed) === r) {
          numericRolls.push(parsed);
        } else {
          hasNonNumeric = true;
        }
      }

      const duplicateRolls: string[] = [];
      for (const [r, count] of rollCounts.entries()) {
        if (count > 1) duplicateRolls.push(r);
      }

      const sortedNumeric = [...new Set(numericRolls)].sort((a, b) => a - b);
      const isContiguousNow =
        !hasNonNumeric &&
        duplicateRolls.length === 0 &&
        sortedNumeric.length === totalCount &&
        sortedNumeric[0] === 1 &&
        sortedNumeric[totalCount - 1] === totalCount;

      const minRoll = sortedNumeric.length > 0 ? sortedNumeric[0] : "—";
      const maxRoll = sortedNumeric.length > 0 ? sortedNumeric[sortedNumeric.length - 1] : "—";
      const rangeStr = `${minRoll}..${maxRoll}`;

      if (isContiguousNow) {
        console.log(`  [OK]     ${cls.class_name.padEnd(16)} (${totalCount} students, Roll 1..${totalCount} contiguous)`);
        continue;
      }

      totalClassesWithIssues++;

      const issues: string[] = [];
      if (duplicateRolls.length > 0) issues.push(`Duplicates: [${duplicateRolls.join(", ")}]`);
      if (hasNonNumeric) issues.push(`Non-numeric rolls present`);
      if (sortedNumeric.length !== totalCount || sortedNumeric[0] !== 1 || sortedNumeric[sortedNumeric.length - 1] !== totalCount) {
        issues.push(`Gaps present (range ${rangeStr} for ${totalCount} students)`);
      }

      console.log(`  [GAP]    ${cls.class_name.padEnd(16)} (${totalCount} students) -> ${issues.join(" | ")}`);

      // Determine target ordering
      const orderedStudents = [...students];
      if (sortPreference === "name") {
        orderedStudents.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
      } else if (sortPreference === "serial") {
        orderedStudents.sort((a, b) => a.serialNumber - b.serialNumber);
      } else {
        // default: sort by current roll numerically if valid, else serial number
        orderedStudents.sort((a, b) => {
          const numA = parseInt(a.currentRoll, 10);
          const numB = parseInt(b.currentRoll, 10);
          if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
          return a.serialNumber - b.serialNumber;
        });
      }

      // Assign contiguous numbers 1..N
      const newAssignments = orderedStudents.map((s, idx) => ({
        studentId: s._id,
        name: s.name,
        oldRoll: s.currentRoll,
        newRoll: String(idx + 1),
      }));

      const changes = newAssignments.filter((a) => a.oldRoll !== a.newRoll);
      console.log(`           Planned fixes: ${changes.length} of ${totalCount} roll numbers will be re-aligned.`);

      if (isApply) {
        const timestamp = Date.now();

        // Phase 1: Assign guaranteed unique temporary roll numbers to avoid MongoDB compound unique index collisions
        for (let i = 0; i < newAssignments.length; i++) {
          const a = newAssignments[i];
          const tempRoll = `__tmp_${timestamp}_${i}_${a.studentId.toString().slice(-6)}`;
          await StudentModel.updateOne(
            {
              _id: a.studentId,
              "classes.class_id": cls._id,
              "classes.session_id": session._id,
            },
            {
              $set: {
                "classes.$.rollnumber": tempRoll,
              },
            }
          );
        }

        // Phase 2: Assign final contiguous roll numbers 1..N
        for (const a of newAssignments) {
          await StudentModel.updateOne(
            {
              _id: a.studentId,
              "classes.class_id": cls._id,
              "classes.session_id": session._id,
            },
            {
              $set: {
                "classes.$.rollnumber": a.newRoll,
              },
            }
          );
        }

        totalStudentsRepaired += changes.length;
        console.log(`           ✓ Successfully re-aligned ${cls.class_name} to contiguous 1..${totalCount}`);
      }
    }
  }

  console.log("\n=======================================================");
  console.log("                     SUMMARY                           ");
  console.log("=======================================================");
  console.log(`Total Classes Audited:       ${totalClassesAudited}`);
  console.log(`Classes with Gaps/Issues:    ${totalClassesWithIssues}`);
  if (isApply) {
    console.log(`Total Roll Numbers Repaired: ${totalStudentsRepaired}`);
    console.log(`Status:                      SUCCESSFULLY APPLIED IN DATABASE`);
  } else {
    console.log(`Status:                      DRY RUN COMPLETED (No changes written)`);
    console.log(`Tip:                         To apply changes, run with: --apply`);
  }
  console.log("=======================================================\n");

  await mongoose.disconnect();
  console.log("Disconnected from database.");
  process.exit(0);
}

run().catch((err) => {
  console.error("Script encountered fatal error:", err);
  process.exit(1);
});
