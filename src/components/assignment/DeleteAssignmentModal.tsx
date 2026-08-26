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
import { useDeleteAssignment } from "@/features/assignment";

export function DeleteAssignmentModal() {
  const isOpen = useIsModalOpen("assignment.delete");
  const { closeModal } = useModal();
  const props = useModalProps("assignment.delete");
  const deleteAssignment = useDeleteAssignment();

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) closeModal("assignment.delete");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete this assignment? This action is permanent and cannot be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteAssignment.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleteAssignment.isPending}
            onClick={() => {
              if (props?._id) deleteAssignment.mutate(props._id);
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
