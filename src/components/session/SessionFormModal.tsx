"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateLocal } from "@/lib/utils";
import { Calendar, Loader2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import DatePicker from "@/components/common/DatePicker";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { sessionFormSchema, SessionFormValues, useSaveSession } from "@/features/session";

const EMPTY_VALUES: SessionFormValues = {
  _id: "new",
  name: "",
  startDate: formatDateLocal(new Date()),
  endDate: formatDateLocal(new Date()),
};

export function SessionFormModal() {
  const isOpen = useIsModalOpen("session.upsert");
  const { closeModal } = useModal();
  const props = useModalProps("session.upsert");
  const session = props?.session;
  const saveSession = useSaveSession();

  const form = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    form.reset(
      session
        ? { _id: session._id, name: session.name, startDate: session.startDate, endDate: session.endDate }
        : EMPTY_VALUES
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, session]);

  const isEditing = session?._id && session._id !== "new";

  const onSubmit = (data: SessionFormValues) => {
    saveSession.mutate(data, {
      onSuccess: () => form.reset(EMPTY_VALUES),
    });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeModal("session.upsert");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-md w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <Calendar className="w-3.5 h-3.5" />
            Academic Timeline
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            {isEditing ? "Edit Academic Session" : "Create New Session"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure the academic term dates and official session designation.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Session Name / Academic Year
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. 2025-26"
                        type="text"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Standard 4-digit start and 2-digit end year format (YYYY-YY).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold text-foreground">
                        Start Date
                      </FormLabel>
                      <FormControl>
                        <DatePicker
                          onChange={(e) => form.setValue("startDate", formatDateLocal(e!))}
                          value={form.getValues("startDate")}
                          className="w-full h-10 bg-surface border-border-subtle"
                          futureDateAllowed
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endDate"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold text-foreground">
                        End Date
                      </FormLabel>
                      <FormControl>
                        <DatePicker
                          onChange={(e) => form.setValue("endDate", formatDateLocal(e!))}
                          className="w-full h-10 bg-surface border-border-subtle"
                          futureDateAllowed
                          value={form.getValues("endDate")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("session.upsert")}
                disabled={saveSession.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saveSession.isPending} className="min-w-[120px]">
                {saveSession.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Update Session"
                ) : (
                  "Create Session"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
