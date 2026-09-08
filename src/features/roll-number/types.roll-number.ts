import {
  StudentRollItem,
  ClassRollStatusResult,
} from "@/server/services/class/get-class-roll-status.service";
import {
  AlignRollNumbersResult,
} from "@/server/services/class/align-roll-numbers.service";
import {
  AlignRollNumbersInput,
  RollNumberAssignment,
} from "@/server/validators/roll-number.validator";

export type {
  StudentRollItem,
  ClassRollStatusResult,
  AlignRollNumbersResult,
  AlignRollNumbersInput,
  RollNumberAssignment,
};

export interface RollNumberDraftItem {
  studentId: string;
  name: string;
  fatherName: string;
  serialNumber: number;
  currentRollNumber: string;
  newRollNumber: string;
  image_url: string;
}
