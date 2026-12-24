"use client";

import { useMemo } from "react";
import { useModalStore, ModalKey } from "@/stores/modal.store";
import { HolidayFormModal } from "@/components/holiday/HolidayFormModal";
import { DeleteHolidayModal } from "@/components/holiday/DeleteHolidayModal";
import { SessionFormModal } from "@/components/session/SessionFormModal";
import { DeleteSessionModal } from "@/components/session/DeleteSessionModal";
import { ClassFormModal } from "@/components/class/ClassFormModal";
import { AssignOptionalSubjectsModal } from "@/components/class/AssignOptionalSubjectsModal";
import { ClassChangeConfirmModal } from "@/components/class/ClassChangeConfirmModal";
import { StudentFormModal } from "@/components/student/StudentFormModal";
import { AssignmentFormModal } from "@/components/assignment/AssignmentFormModal";
import { DeleteAssignmentModal } from "@/components/assignment/DeleteAssignmentModal";
import { UserFormModal } from "@/components/users/UserFormModal";
import { FeeStructureModal } from "@/components/fees/FeeStructureModal";
import { FeeReceiptModal } from "@/components/fees/FeeReceiptModal";
import { StudentConcessionModal } from "@/components/fees/StudentConcessionModal";
import { VoidPaymentModal } from "@/components/fees/VoidPaymentModal";
import { ResultTemplateFormModal } from "@/components/result-templates/ResultTemplateFormModal";

const REGISTRY: Record<ModalKey, React.ComponentType> = {
  "holiday.upsert": HolidayFormModal,
  "holiday.delete": DeleteHolidayModal,
  "session.upsert": SessionFormModal,
  "session.delete": DeleteSessionModal,
  "class.upsert": ClassFormModal,
  "class.optional_subjects": AssignOptionalSubjectsModal,
  "student.upsert": StudentFormModal,
  "class.change.confirm": ClassChangeConfirmModal,
  "assignment.create": AssignmentFormModal,
  "assignment.delete": DeleteAssignmentModal,
  "user.upsert": UserFormModal,
  "fee.structure.upsert": FeeStructureModal,
  "fee.receipt": FeeReceiptModal,
  "fee.concession": StudentConcessionModal,
  "fee.void": VoidPaymentModal,
  "resultTemplate.upsert": ResultTemplateFormModal,
};

export function ModalRenderer() {
  const stack = useModalStore((s) => s.stack);
  const openKeys = useMemo(
    () => Array.from(new Set(stack.map((entry) => entry.key))),
    [stack]
  );

  return (
    <>
      {openKeys.map((key) => {
        const Component = REGISTRY[key];
        return <Component key={key} />;
      })}
    </>
  );
}
