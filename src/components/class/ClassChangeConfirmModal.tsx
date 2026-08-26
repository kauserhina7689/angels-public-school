"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";

export function ClassChangeConfirmModal() {
  const isOpen = useIsModalOpen("class.change.confirm");
  const { closeModal } = useModal();
  const props = useModalProps("class.change.confirm");

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) closeModal("class.change.confirm");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            Changing this student&apos;s class will permanently delete all marks and attendance
            records associated with their current class. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (props) {
                props.onConfirm(props.pendingClassId);
              }
              closeModal("class.change.confirm");
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Confirm Change
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
