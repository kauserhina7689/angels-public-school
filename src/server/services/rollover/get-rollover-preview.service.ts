import { ClassModel } from "@/server/DB/models/Class";
import { Session } from "@/server/DB/models/session";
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
}

function findSuggestedNextClassName(currentName: string): string | null {
  const clean = currentName.trim();
  const lower = clean.toLowerCase();

  if (lower === "nursery") return "LKG";
  if (lower === "lkg") return "UKG";
  if (lower === "ukg") return "Class 1";

  // Match patterns like "Class 8A", "Class 8", "8A", "8", "Grade 8A"
  const match = clean.match(/^(class|grade)?\s*(\d+)\s*([a-z]?)$/i);
  if (match) {
    const prefix = match[1] ? match[1] + " " : "Class ";
    const currentNum = parseInt(match[2], 10);
    const section = match[3] ? match[3].toUpperCase() : "";

    // If Class 10 or 12, consider terminal
    if (currentNum >= 10 && currentNum < 11) {
      // If school has Class 11, we could suggest Class 11, but often Class 10 is terminal
      return `${prefix}11${section}`.trim();
    }
    if (currentNum >= 12) {
      return null; // Terminal graduated
    }
    return `${prefix}${currentNum + 1}${section}`.trim();
  }

  return null;
}

export async function getRolloverPreviewService(
  sourceSessionId: string,
  targetSessionId: string
): Promise<RolloverPreviewResult> {
  const [sourceSession, targetSession] = await Promise.all([
    Session.findById(sourceSessionId).select("_id name").lean(),
    Session.findById(targetSessionId).select("_id name").lean(),
  ]);

  if (!sourceSession) {
    throw new AppError("Source academic session not found.", HttpStatus.NOT_FOUND);
  }
  if (!targetSession) {
    throw new AppError("Target academic session not found.", HttpStatus.NOT_FOUND);
  }

  const [sourceClasses, targetClasses] = await Promise.all([
    ClassModel.find({ session: sourceSessionId }).select("_id class_name category students subjects").lean(),
    ClassModel.find({ session: targetSessionId }).select("_id class_name category").lean(),
  ]);

  const targetByName = new Map(
    targetClasses.map((c) => [c.class_name.trim().toLowerCase(), c])
  );

  const previewItems: ClassRolloverPreviewItem[] = sourceClasses.map((src) => {
    const existingTarget = targetByName.get(src.class_name.trim().toLowerCase());
    const suggestedNextName = findSuggestedNextClassName(src.class_name);
    const suggestedTarget = suggestedNextName
      ? targetByName.get(suggestedNextName.toLowerCase())
      : undefined;

    const isTerminal = !suggestedNextName || src.class_name.toLowerCase().includes("10") || src.class_name.toLowerCase().includes("12");

    return {
      sourceClassId: src._id.toString(),
      sourceClassName: src.class_name,
      category: src.category || "Standard",
      studentCount: (src.students || []).length,
      subjectCount: (src.subjects || []).length,
      existingTargetClassId: existingTarget?._id.toString(),
      suggestedNextClassId: suggestedTarget?._id.toString(),
      suggestedNextClassName: suggestedNextName || undefined,
      isTerminalClass: isTerminal,
    };
  });

  const sSession = sourceSession as unknown as { _id: { toString(): string }; name: string };
  const tSession = targetSession as unknown as { _id: { toString(): string }; name: string };

  return {
    sourceSession: { _id: sSession._id.toString(), name: sSession.name },
    targetSession: { _id: tSession._id.toString(), name: tSession.name },
    classes: previewItems,
  };
}
