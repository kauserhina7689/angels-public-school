import mongoose from "mongoose";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";
import { CreateFeeStructureInput, UpdateFeeStructureInput } from "@/server/validators/fees.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

function computeTotalAnnualAmount(heads: { amount: number; frequency: string }[]): number {
  return heads.reduce((sum, h) => {
    if (h.frequency === "monthly") return sum + h.amount * 12;
    if (h.frequency === "quarterly") return sum + h.amount * 4;
    return sum + h.amount;
  }, 0);
}

export async function createFeeStructureService(sessionId: string, input: CreateFeeStructureInput) {
  const totalAnnualAmount = computeTotalAnnualAmount(input.fee_heads);

  const doc = await FeeStructureModel.create({
    name: input.name,
    session_id: new mongoose.Types.ObjectId(sessionId),
    class_ids: input.class_ids.map((id) => new mongoose.Types.ObjectId(id)),
    fee_heads: input.fee_heads,
    totalAnnualAmount,
  });

  return { _id: doc._id.toString(), message: "Fee structure created successfully" };
}

export async function updateFeeStructureService(id: string, input: UpdateFeeStructureInput) {
  const structure = await FeeStructureModel.findById(id);
  if (!structure) {
    throw new AppError("Fee structure not found", HttpStatus.NOT_FOUND);
  }

  if (input.name) structure.name = input.name;
  if (input.class_ids) {
    structure.class_ids = input.class_ids.map((cid) => new mongoose.Types.ObjectId(cid));
  }
  if (input.fee_heads) {
    structure.fee_heads = input.fee_heads;
    structure.totalAnnualAmount = computeTotalAnnualAmount(input.fee_heads);
  }

  await structure.save();
  return { _id: structure._id.toString(), message: "Fee structure updated successfully" };
}

export async function deleteFeeStructureService(id: string) {
  const structure = await FeeStructureModel.findByIdAndDelete(id);
  if (!structure) {
    throw new AppError("Fee structure not found", HttpStatus.NOT_FOUND);
  }
  return { message: "Fee structure deleted successfully" };
}
