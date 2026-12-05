import { Types } from "mongoose";
import { StudentFeeCustomizationModel } from "@/server/DB/models/StudentFeeCustomization";
import { SetStudentConcessionInput } from "@/server/validators/fees.validator";
import { StudentModel } from "@/server/DB/models/student";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function setStudentConcessionService(
  sessionId: string,
  input: SetStudentConcessionInput
) {
  const student = await StudentModel.findById(input.studentId);
  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  // Allow concession value 0 IF there are exemptions/overrides
  const hasExemptions = input.exemptedHeadIds && input.exemptedHeadIds.length > 0;
  const hasOverrides = input.customHeadAmounts && input.customHeadAmounts.length > 0;

  if (input.discountValue <= 0 && !hasExemptions && !hasOverrides) {
    // Remove concession if discount is 0 or less and no custom exemptions/overrides
    await StudentFeeCustomizationModel.findOneAndDelete({
      student_id: new Types.ObjectId(input.studentId),
      session_id: new Types.ObjectId(sessionId),
    });
    return { success: true, removed: true };
  }

  const customization = await StudentFeeCustomizationModel.findOneAndUpdate(
    {
      student_id: new Types.ObjectId(input.studentId),
      session_id: new Types.ObjectId(sessionId),
    },
    {
      discountType: input.discountType,
      discountValue: input.discountValue,
      reason: input.reason,
      exemptedHeadIds: input.exemptedHeadIds || [],
      customHeadAmounts: input.customHeadAmounts?.map(amt => ({
        head_id: amt.head_id,
        amount: amt.amount
      })) || [],
    },
    { upsert: true, new: true }
  );

  return customization;
}
