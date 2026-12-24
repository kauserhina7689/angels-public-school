"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { useDeleteSession, useSessionDeletePreview } from "@/features/session";

const COUNT_LABELS: { key: keyof import("@/features/session/api.session").SessionDeleteCounts; label: string }[] = [
  { key: "classes", label: "Classes" },
  { key: "enrollments", label: "Student Enrollments" },
  { key: "marks", label: "Marks Records" },
  { key: "attendance", label: "Attendance Records" },
  { key: "feeStructures", label: "Fee Structures" },
  { key: "feePayments", label: "Fee Payments" },
  { key: "feeCustomizations", label: "Fee Concessions" },
  { key: "holidays", label: "Holidays" },
  { key: "assignments", label: "Assignments" },
  { key: "resultTemplates", label: "Result Templates" },
  { key: "rolloverJobs", label: "Rollover Jobs" },
  { key: "rolloverDrafts", label: "Rollover Drafts" },
];

export function DeleteSessionModal() {
  const isOpen = useIsModalOpen("session.delete");
  const { closeModal } = useModal();
  const props = useModalProps("session.delete");
  const session = props?.session;

  const [confirmName, setConfirmName] = useState("");
  const { data: preview, isLoading, isError, error } = useSessionDeletePreview(
    session?._id ?? null,
    isOpen
  );
  const deleteSession = useDeleteSession();

  useEffect(() => {
    if (isOpen) setConfirmName("");
  }, [isOpen, session?._id]);

  const expectedName = session?.name ?? "";
  const isMatch = confirmName.trim() === expectedName && expectedName.length > 0;
  const isBlocked = Boolean(preview?.isLastSession);

  const handleClose = () => {
    if (deleteSession.isPending) return;
    setConfirmName("");
    closeModal("session.delete");
  };

  const handleConfirm = () => {
    if (!session || !isMatch || isBlocked) return;
    deleteSession.mutate({ id: session._id, confirmName: confirmName.trim() });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-lg w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-destructive-border bg-destructive-subtle/40 shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-destructive font-semibold text-xs uppercase tracking-wide">
            <AlertTriangle className="w-4 h-4" />
            Permanent Cascade Delete
          </div>
          <DialogTitle className="text-lg font-bold text-foreground">
            Delete Session &ldquo;{expectedName}&rdquo;?
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            This action cannot be undone. All records scoped to this academic session will be permanently deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <div className="p-3 rounded-lg border border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground text-xs">
              {error instanceof Error ? error.message : "Failed to load session impact preview."}
            </div>
          ) : preview ? (
            <>
              {preview.isLastSession && (
                <div className="p-3 rounded-lg border border-warning-border bg-warning-subtle text-warning-subtle-foreground text-xs font-medium">
                  You cannot delete the only remaining academic session. Create another session first.
                </div>
              )}

              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Records to be permanently deleted
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {COUNT_LABELS.map(({ key, label }) => {
                    const count = preview.counts[key];
                    return (
                      <div
                        key={key}
                        className={`rounded-lg border p-2.5 text-center ${
                          count > 0
                            ? "border-destructive-border bg-destructive-subtle/30"
                            : "border-border-subtle bg-surface/50 opacity-70"
                        }`}
                      >
                        <p className={`text-base font-bold font-mono ${count > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                          {count.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">{label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg border border-border-subtle bg-surface text-[11px] text-muted-foreground">
                <strong className="text-foreground">Note:</strong> Student master profiles are preserved and will remain in the system for other sessions.
              </div>

              {!preview.isLastSession && (
                <div className="space-y-1.5 pt-1">
                  <label htmlFor="confirm-session-name" className="text-xs font-semibold text-foreground block">
                    Type <span className="font-mono text-destructive">{expectedName}</span> to confirm
                  </label>
                  <Input
                    id="confirm-session-name"
                    value={confirmName}
                    onChange={(e) => setConfirmName(e.target.value)}
                    placeholder={expectedName}
                    className="h-9 font-mono text-sm bg-surface"
                    autoComplete="off"
                    disabled={deleteSession.isPending}
                  />
                </div>
              )}
            </>
          ) : null}
        </div>

        <DialogFooter className="p-4 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={deleteSession.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={!isMatch || isBlocked || isLoading || isError || deleteSession.isPending}
            onClick={handleConfirm}
            className="min-w-[170px]"
          >
            {deleteSession.isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Delete Session Permanently
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
