import {
  CopyClassesInput,
  PromoteStudentsInput,
  PromotionAction,
} from "@/server/validators/rollover.validator";
import {
  CopyClassesResult,
} from "@/server/services/rollover/copy-classes.service";
import {
  RolloverPreviewResult,
  ClassRolloverPreviewItem,
} from "@/server/services/rollover/get-rollover-preview.service";
import {
  PromotionCandidateStudent,
} from "@/server/services/rollover/list-class-students-for-promotion.service";
import {
  PromoteStudentsResult,
} from "@/server/services/rollover/promote-students.service";

export type {
  CopyClassesInput,
  CopyClassesResult,
  RolloverPreviewResult,
  ClassRolloverPreviewItem,
  PromotionCandidateStudent,
  PromoteStudentsInput,
  PromoteStudentsResult,
  PromotionAction,
};

export interface StudentPromotionDraftState {
  studentId: string;
  name: string;
  currentRollNumber: string;
  serialNumber: number;
  fatherName: string;
  image_url: string;
  action: PromotionAction;
  targetClassId: string;
  newRollNumber: string;
  remarks: string;
  isAlreadyEnrolled: boolean;
}
