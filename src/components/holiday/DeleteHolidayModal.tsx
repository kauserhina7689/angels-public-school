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
import { useDeleteHoliday } from "@/features/holiday";

export function DeleteHolidayModal() {
  const isOpen = useIsModalOpen("holiday.delete");
  const { closeModal } = useModal();
  const props = useModalProps("holiday.delete");
  const deleteHoliday = useDeleteHoliday();

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) closeModal("holiday.delete");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete this holiday? This action is permanent and cannot be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteHoliday.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleteHoliday.isPending}
            onClick={() => {
              if (props?.holiday) deleteHoliday.mutate(props.holiday._id);
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Continue
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
