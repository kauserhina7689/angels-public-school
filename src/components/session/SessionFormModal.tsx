"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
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
import { Badge } from "@/components/ui/badge";
import { formatDateLocal } from "@/lib/utils";
import { Calendar, Loader2, Sparkles, Clock, AlertTriangle } from "lucide-react";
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
  endDate: formatDateLocal(new Date(new Date().setFullYear(new Date().getFullYear() + 1))),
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

  const isEditing = Boolean(session?._id && session._id !== "new");

  const startDateVal = form.watch("startDate");
  const endDateVal = form.watch("endDate");
  const nameVal = form.watch("name");

  // Calculate duration summary
  const durationInfo = useMemo(() => {
    if (!startDateVal || !endDateVal) return null;
    const start = new Date(startDateVal).getTime();
    const end = new Date(endDateVal).getTime();
    if (isNaN(start) || isNaN(end)) return null;
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
    const diffMonths = Math.round(diffDays / 30.4375);
    const isValid = end > start;
    return { diffDays, diffMonths, isValid };
  }, [startDateVal, endDateVal]);

  // Quick Preset Handlers
  const applyPreset = (startMonth: number, startDay: number, endMonth: number, endDay: number) => {
    // Extract base year from session name (e.g. "2026-27" -> 2026) or fallback to current year
    let baseYear = new Date().getFullYear();
    const match = nameVal.match(/^(\d{4})/);
    if (match) {
      baseYear = parseInt(match[1], 10);
    }

    const startYear = baseYear;
    const endYear = startMonth <= endMonth ? baseYear : baseYear + 1;

    const startDate = new Date(startYear, startMonth - 1, startDay);
    const endDate = new Date(endYear, endMonth - 1, endDay);

    form.setValue("startDate", formatDateLocal(startDate), { shouldValidate: true });
    form.setValue("endDate", formatDateLocal(endDate), { shouldValidate: true });

    // Auto-generate name if empty or default
    if (!nameVal.trim()) {
      const nextShortYear = String(endYear).slice(-2);
      form.setValue("name", `${startYear}-${nextShortYear}`, { shouldValidate: true });
    }
  };

  const onSubmit = (data: SessionFormValues) => {
    saveSession.mutate(data, {
      onSuccess: (res) => {
        if (!isEditing && res?.data) {
          props?.onCreated?.(res.data);
        }
        form.reset(EMPTY_VALUES);
      },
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
      <DialogContent className="max-w-md w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden shadow-lg border-border-subtle bg-card">
        <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1 bg-surface/50">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <Calendar className="w-3.5 h-3.5" />
            Academic Timeline
          </div>
          <DialogTitle className="text-lg sm:text-xl font-bold text-foreground">
            {isEditing ? "Edit Academic Session" : "Create New Session"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure the academic term dates and official session designation.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* Session Name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Session Name / Academic Year</span>
                      <span className="text-[10px] font-normal text-muted-foreground">Format: YYYY-YY</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. 2025-26"
                        type="text"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary font-medium"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Official designation used across report cards, fee records, and roll registers.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Quick Term Presets */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-primary" />
                    Quick Term Presets:
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] px-2 bg-surface hover:bg-card border-border-subtle"
                    onClick={() => applyPreset(4, 1, 3, 31)}
                  >
                    Apr 1 – Mar 31 (Standard)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] px-2 bg-surface hover:bg-card border-border-subtle"
                    onClick={() => applyPreset(6, 1, 5, 31)}
                  >
                    Jun 1 – May 31
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[10px] px-2 bg-surface hover:bg-card border-border-subtle"
                    onClick={() => applyPreset(1, 1, 12, 31)}
                  >
                    Jan 1 – Dec 31
                  </Button>
                </div>
              </div>

              {/* Date Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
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
                          onChange={(e) => form.setValue("startDate", formatDateLocal(e!), { shouldValidate: true })}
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
                          onChange={(e) => form.setValue("endDate", formatDateLocal(e!), { shouldValidate: true })}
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

              {/* Live Duration Feedback */}
              {durationInfo && (
                <div
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                    durationInfo.isValid
                      ? "bg-surface border-border-subtle text-foreground"
                      : "bg-destructive-subtle border-destructive-border text-destructive-subtle-foreground"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {durationInfo.isValid ? (
                      <Clock className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                    )}
                    <span className="font-medium">
                      {durationInfo.isValid
                        ? `Term Span: ${durationInfo.diffMonths} Months (${durationInfo.diffDays} days)`
                        : "Invalid Term Range: End Date must be after Start Date"}
                    </span>
                  </div>
                  {durationInfo.isValid && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      Valid Timeline
                    </Badge>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("session.upsert")}
                disabled={saveSession.isPending}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saveSession.isPending}
                className="min-w-[120px] h-8 text-xs shadow-2xs"
              >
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

