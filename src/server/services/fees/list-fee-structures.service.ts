import { Types } from "mongoose";
import { FeeStructureModel } from "@/server/DB/models/FeeStructure";

export interface PopulatedFeeStructure {
  _id: string;
  name: string;
  session_id: string;
  class_ids: string[];
  classes: { _id: string; class_name: string }[];
  fee_heads: {
    head_id: string;
    name: string;
    amount: number;
    frequency: "one_time" | "monthly" | "quarterly" | "annual";
    monthOffset?: number;
    priority?: number;
  }[];
  totalAnnualAmount: number;
  createdAt: string;
}

export async function listFeeStructuresService(sessionId: string): Promise<PopulatedFeeStructure[]> {
  const structures = await FeeStructureModel.find({ session_id: sessionId })
    .populate("class_ids", "_id class_name")
    .sort({ createdAt: -1 })
    .lean();

  return structures.map((doc) => {
    const rawClassIds = (doc.class_ids || []) as unknown[];

    const classes = rawClassIds.map((c) => {
      if (c && typeof c === "object" && "_id" in c) {
        const obj = c as { _id: Types.ObjectId | string; class_name?: string };
        return {
          _id: String(obj._id),
          class_name: obj.class_name || "Unassigned",
        };
      }
      return {
        _id: String(c),
        class_name: "Unassigned",
      };
    });

    return {
      _id: (doc._id as Types.ObjectId).toString(),
      name: doc.name,
      session_id: doc.session_id.toString(),
      class_ids: classes.map((c) => c._id),
      classes,
      fee_heads: doc.fee_heads || [],
      totalAnnualAmount: doc.totalAnnualAmount,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    };
  });
}
