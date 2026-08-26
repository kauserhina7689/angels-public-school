"use client";

import { useMemo } from "react";
import { useModalStore, ModalKey } from "@/stores/modal.store";
import { HolidayFormModal } from "@/components/holiday/HolidayFormModal";
import { DeleteHolidayModal } from "@/components/holiday/DeleteHolidayModal";
import { SessionFormModal } from "@/components/session/SessionFormModal";
import { ClassFormModal } from "@/components/class/ClassFormModal";
import { ClassChangeConfirmModal } from "@/components/class/ClassChangeConfirmModal";
import { StudentFormModal } from "@/components/student/StudentFormModal";
import { AssignmentFormModal } from "@/components/assignment/AssignmentFormModal";
import { DeleteAssignmentModal } from "@/components/assignment/DeleteAssignmentModal";

const REGISTRY: Record<ModalKey, React.ComponentType> = {
  "holiday.upsert": HolidayFormModal,
  "holiday.delete": DeleteHolidayModal,
  "session.upsert": SessionFormModal,
  "class.upsert": ClassFormModal,
  "student.upsert": StudentFormModal,
  "class.change.confirm": ClassChangeConfirmModal,
  "assignment.create": AssignmentFormModal,
  "assignment.delete": DeleteAssignmentModal,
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
