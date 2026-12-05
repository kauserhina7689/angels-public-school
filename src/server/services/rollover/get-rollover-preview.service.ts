import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { Session } from "@/server/DB/models/session";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface ClassRolloverPreviewItem {
  sourceClassId: string;
  sourceClassName: string;
  category: "PrePrimary" | "Standard";
  studentCount: number;
  subjectCount: number;
  existingTargetClassId?: string;
  suggestedNextClassId?: string;
  suggestedNextClassName?: string;
  isTerminalClass: boolean;
}

export interface RolloverPreviewResult {
  sourceSession: { _id: string; name: string };
  targetSession: { _id: string; name: string };
  classes: ClassRolloverPreviewItem[];
  allTargetClasses?: { _id: string; class_name: string }[];
  targetClassStats?: Record<string, { maxNumericRoll: number }>;
}

const ROMAN_NUMERALS: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  xi: 11,
  xii: 12,
};

const NUM_TO_ROMAN: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
  11: "XI",
  12: "XII",
};

function normalizeClassNameForLookup(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function findSuggestedNextClassNames(currentName: string): string[] {
  const clean = currentName.trim();
  const lower = clean.toLowerCase();

  // Pre-primary sequence
  if (lower.startsWith("nursery")) {
    const section = clean.replace(/nursery/i, "").trim();
    return section ? [`LKG ${section}`, "LKG"] : ["LKG"];
  }
  if (lower.startsWith("lkg") || lower.startsWith("l.k.g")) {
    const section = clean.replace(/l\.?k\.?g/i, "").trim();
    return section ? [`UKG ${section}`, "UKG"] : ["UKG"];
  }
  if (lower.startsWith("ukg") || lower.startsWith("u.k.g")) {
    const section = clean.replace(/u\.?k\.?g/i, "").trim();
    return section
      ? [`Class 1 ${section}`, `Class I ${section}`, "Class 1", "Class I", "Class 1st", "Class Ist"]
      : ["Class 1", "Class I", "Class 1st", "Class Ist"];
  }

  // Check Roman Numeral pattern e.g., "Class I B", "Class II", "Grade III A", "Ist", "IInd", "IIIrd"
  const romanMatch = clean.match(/^(class|grade)?\s*(xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\s*(st|nd|rd|th)?\s*([a-z]?)$/i);
  if (romanMatch) {
    const prefix = romanMatch[1] ? romanMatch[1] + " " : "Class ";
    const romanStr = romanMatch[2].toLowerCase();
    const currentNum = ROMAN_NUMERALS[romanStr];
    const section = romanMatch[4] ? romanMatch[4].toUpperCase() : "";

    if (currentNum && currentNum < 12) {
      const nextNum = currentNum + 1;
      const nextRoman = NUM_TO_ROMAN[nextNum];
      const candidates: string[] = [];
      if (section) {
        candidates.push(`${prefix}${nextRoman} ${section}`.trim());
        candidates.push(`${prefix}${nextNum} ${section}`.trim());
      }
      candidates.push(`${prefix}${nextRoman}`.trim());
      candidates.push(`${prefix}${nextNum}`.trim());
      return candidates;
    }
    return [];
  }

  // Check Numeric pattern e.g. "Class 8A", "Class 8", "8A", "8", "Grade 8A"
  const numMatch = clean.match(/^(class|grade)?\s*(\d+)\s*(st|nd|rd|th)?\s*([a-z]?)$/i);
  if (numMatch) {
    const prefix = numMatch[1] ? numMatch[1] + " " : "Class ";
    const currentNum = parseInt(numMatch[2], 10);
    const section = numMatch[4] ? numMatch[4].toUpperCase() : "";

    if (currentNum < 12) {
      const nextNum = currentNum + 1;
      const nextRoman = NUM_TO_ROMAN[nextNum] || "";
      const candidates: string[] = [];
      if (section) {
        candidates.push(`${prefix}${nextNum} ${section}`.trim());
        if (nextRoman) candidates.push(`${prefix}${nextRoman} ${section}`.trim());
      }
      candidates.push(`${prefix}${nextNum}`.trim());
      if (nextRoman) candidates.push(`${prefix}${nextRoman}`.trim());
      return candidates;
    }
    return [];
  }

  return [];
}

export async function getRolloverPreviewService(
  sourceSessionId: string,
  targetSessionId: string
): Promise<RolloverPreviewResult> {
  const [sourceSession, targetSession] = await Promise.all([
    Session.findById(sourceSessionId).select("_id name startDate").lean(),
    Session.findById(targetSessionId).select("_id name startDate").lean(),
  ]);

  if (!sourceSession) {
    throw new AppError("Source academic session not found.", HttpStatus.NOT_FOUND);
  }
  if (!targetSession) {
    throw new AppError("Target academic session not found.", HttpStatus.NOT_FOUND);
  }

  const [sourceClasses, targetClasses, sourceEnrollmentCounts] = await Promise.all([
    ClassModel.find({ session: sourceSessionId }).select("_id class_name category subjects").lean(),
    ClassModel.find({ session: targetSessionId }).select("_id class_name category").lean(),
    // C2: Aggregate accurate student counts from ClassStudentRelationModel
    ClassStudentRelationModel.aggregate([
      { $match: { session_id: new mongoose.Types.ObjectId(sourceSessionId) } },
      { $group: { _id: "$class_id", count: { $sum: 1 } } },
    ]),
  ]);

  const studentCountMap = new Map<string, number>(
    sourceEnrollmentCounts.map((r: { _id: mongoose.Types.ObjectId; count: number }) => [
      r._id.toString(),
      r.count,
    ])
  );

  const targetByName = new Map(
    targetClasses.map((c) => [normalizeClassNameForLookup(c.class_name), c])
  );

  const previewItems: ClassRolloverPreviewItem[] = sourceClasses.map((src) => {
    const existingTarget = targetByName.get(normalizeClassNameForLookup(src.class_name));
    const suggestedNames = findSuggestedNextClassNames(src.class_name);
    
    // Find first matching target class from suggestions
    let suggestedTarget: typeof targetClasses[0] | undefined;
    let chosenSuggestedName: string | undefined;

    for (const name of suggestedNames) {
      const match = targetByName.get(normalizeClassNameForLookup(name));
      if (match) {
        suggestedTarget = match;
        chosenSuggestedName = match.class_name;
        break;
      }
    }

    if (!chosenSuggestedName && suggestedNames.length > 0) {
      chosenSuggestedName = suggestedNames[0];
    }

    const isTerminal =
      suggestedNames.length === 0 ||
      src.class_name.toLowerCase().includes("10") ||
      src.class_name.toLowerCase().includes("12") ||
      src.class_name.toLowerCase().includes("x") ||
      src.class_name.toLowerCase().includes("xii");

    return {
      sourceClassId: src._id.toString(),
      sourceClassName: src.class_name,
      category: src.category || "Standard",
      studentCount: studentCountMap.get(src._id.toString()) || 0,
      subjectCount: (src.subjects || []).length,
      existingTargetClassId: existingTarget?._id.toString(),
      suggestedNextClassId: suggestedTarget?._id.toString(),
      suggestedNextClassName: chosenSuggestedName,
      isTerminalClass: isTerminal,
    };
  });

  // Calculate max roll numbers for existing target classes
  const targetSessionObjId = new mongoose.Types.ObjectId(targetSessionId);
  const relations = await ClassStudentRelationModel.find({ session_id: targetSessionObjId }).select("class_id rollnumber").lean();
  
  const targetClassStats: Record<string, { maxNumericRoll: number }> = {};
  
  for (const rel of relations) {
    const classIdStr = rel.class_id.toString();
    const numericRoll = parseInt(rel.rollnumber || "0", 10);
    const validRoll = isNaN(numericRoll) ? 0 : numericRoll;
    
    if (!targetClassStats[classIdStr]) {
      targetClassStats[classIdStr] = { maxNumericRoll: validRoll };
    } else if (validRoll > targetClassStats[classIdStr].maxNumericRoll) {
      targetClassStats[classIdStr].maxNumericRoll = validRoll;
    }
  }

  const sSession = sourceSession as unknown as { _id: { toString(): string }; name: string };
  const tSession = targetSession as unknown as { _id: { toString(): string }; name: string };

  return {
    sourceSession: { _id: sSession._id.toString(), name: sSession.name },
    targetSession: { _id: tSession._id.toString(), name: tSession.name },
    classes: previewItems,
    allTargetClasses: targetClasses.map(c => ({ _id: c._id.toString(), class_name: c.class_name })),
    targetClassStats,
  };
}
