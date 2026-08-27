"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { holidayFormSchema, HolidayFormData, useSaveHoliday } from "@/features/holiday";

const EMPTY_VALUES: HolidayFormData = {
  _id: "new",
  date: "",
  title: "",
  description: "",
  duration: 1,
};

export function HolidayFormModal() {
  const isOpen = useIsModalOpen("holiday.upsert");
  const { closeModal } = useModal();
  const props = useModalProps("holiday.upsert");
  const holiday = props?.holiday;
  const saveHoliday = useSaveHoliday();

  const form = useForm<HolidayFormData>({
    resolver: zodResolver(holidayFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (holiday) {
      const dateString =
        holiday.date instanceof Date
          ? holiday.date.toISOString().split("T")[0]
          : new Date(holiday.date).toISOString().split("T")[0];
      form.reset({
        _id: holiday._id,
        date: dateString,
        title: holiday.title,
        description: holiday.description || "",
        duration: holiday.duration,
      });
    } else {
      form.reset(EMPTY_VALUES);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, holiday]);

  const onSubmit = (data: HolidayFormData) => {
    saveHoliday.mutate(data, {
      onSuccess: () => {
        form.reset(EMPTY_VALUES);
        form.clearErrors();
      },
      onError: (error) => {
        error.errors?.forEach((err) =>
          form.setError(err.field as keyof HolidayFormData, { message: err.message })
        );
      },
    });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) {
          closeModal("holiday.upsert");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-lg w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0">
          <DialogTitle>{holiday ? "Edit Holiday" : "Add New Holiday"}</DialogTitle>
          <DialogDescription>
            {holiday ? "Update holiday details" : "Create a new holiday for the current session"}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Holiday Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Independence Day" type="text" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Add additional details about the holiday"
                        className="min-h-20"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>Maximum 300 characters</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (Days)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                onClick={() => {
                  closeModal("holiday.upsert");
                  form.reset(EMPTY_VALUES);
                }}
                type="button"
                variant="outline"
                disabled={saveHoliday.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveHoliday.isPending}>
                {saveHoliday.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {holiday ? "Update Holiday" : "Add Holiday"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
