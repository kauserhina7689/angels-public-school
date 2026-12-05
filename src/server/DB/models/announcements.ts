import { announcementsType } from "@/types/school";
import { Document, Model, model, models, Schema } from "mongoose";

interface announcementDocument extends announcementsType, Document {}

const announcementsSchema = new Schema<announcementDocument>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  attachment: { type: String },
});

announcementsSchema.index({ date: -1 });

export const AnnounementsModel: Model<announcementDocument> =
  models.announcements ||
  model<announcementDocument>("announcements", announcementsSchema);
