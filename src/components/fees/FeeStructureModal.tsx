"use client";

import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModal, useIsModalOpen, useModalProps } from "@/stores/modal.store";
import {
  useCreateFeeStructure,
  useUpdateFeeStructure,
  FeeStructure,
  FeeFrequency,
} from "@/features/fees";
import { useClasses } from "@/features/class";
import { Loader2, Layers, Plus, Trash2, Check, AlertCircle } from "lucide-react";

const feeHeadSchema = z.object({
  head_id: z.string().min(1, "Required"),
  name: z.string().min(1, "Name required"),
  amount: z.coerce.number().min(0, "Positive amount required"),
  frequency: z.enum(["one_time", "monthly", "quarterly", "annual"]),
  monthOffset: z.coerce.number().min(1).max(12).optional(),
});

export const feeStructureFormSchema = z.object({
  name: z.string().min(2, "Structure name is required"),
  class_ids: z.array(z.string()).min(1, "Select at least one class"),
  fee_heads: z.array(feeHeadSchema).min(1, "Add at least one fee head"),
});

export type FeeStructureFormData = z.infer<typeof feeStructureFormSchema>;

const DEFAULT_HEADS = [
  { head_id: "tuition", name: "Tuition Fee", amount: 1500, frequency: "monthly" as FeeFrequency },
  { head_id: "admission", name: "Admission / Annual Charges", amount: 2000, frequency: "one_time" as FeeFrequency },
  { head_id: "exam", name: "Examination Fee", amount: 500, frequency: "quarterly" as FeeFrequency },
];

export function FeeStructureModal() {
  const { closeModal } = useModal();
  const isOpen = useIsModalOpen("fee.structure.upsert");
  const props = useModalProps("fee.structure.upsert");
  const structureToEdit = props?.structure as FeeStructure | undefined;
  const isEditing = !!structureToEdit;

  const { data: classes = [], isLoading: isClassesLoading } = useClasses();
  const createStructure = useCreateFeeStructure();
  const updateStructure = useUpdateFeeStructure();
  const isPending = createStructure.isPending || updateStructure.isPending;

  const form = useForm<FeeStructureFormData>({
    resolver: zodResolver(feeStructureFormSchema),
    defaultValues: {
      name: "",
      class_ids: [],
      fee_heads: DEFAULT_HEADS,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "fee_heads",
  });

  useEffect(() => {
    if (!isOpen) return;
    if (structureToEdit) {
      form.reset({
        name: structureToEdit.name,
        class_ids: (structureToEdit.class_ids || []).map(
          (c: string | { _id: string }) => (typeof c === "string" ? c : c._id)
        ),
        fee_heads: structureToEdit.fee_heads.map((h) => ({
          head_id: h.head_id,
          name: h.name,
          amount: h.amount,
          frequency: h.frequency,
          monthOffset: h.monthOffset,
        })),
      });
    } else {
      form.reset({
        name: "",
        class_ids: [],
        fee_heads: DEFAULT_HEADS,
      });
    }
  }, [isOpen, structureToEdit, form]);

  const watchedHeads = form.watch("fee_heads") || [];
  const watchedClassIds = form.watch("class_ids") || [];

  const selectAllClasses = () => {
    form.setValue(
      "class_ids",
      classes.map((c) => c._id),
      { shouldValidate: true }
    );
  };

  const clearAllClasses = () => {
    form.setValue("class_ids", [], { shouldValidate: true });
  };
  const calculatedAnnualTotal = watchedHeads.reduce((acc, curr) => {
    const amt = Number(curr.amount) || 0;
    if (curr.frequency === "monthly") return acc + amt * 12;
    if (curr.frequency === "quarterly") return acc + amt * 4;
    return acc + amt;
  }, 0);

  const onSubmit = (data: FeeStructureFormData) => {
    if (isEditing) {
      updateStructure.mutate(
        { id: structureToEdit._id, input: data },
        { onSuccess: () => closeModal("fee.structure.upsert") }
      );
    } else {
      createStructure.mutate(data, {
        onSuccess: () => closeModal("fee.structure.upsert"),
      });
    }
  };

  const toggleClass = (classId: string) => {
    const current = form.getValues("class_ids") || [];
    if (current.includes(classId)) {
      form.setValue(
        "class_ids",
        current.filter((id) => id !== classId),
        { shouldValidate: true }
      );
    } else {
      form.setValue("class_ids", [...current, classId], { shouldValidate: true });
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeModal("fee.structure.upsert");
      }}
    >
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <Layers className="w-3.5 h-3.5" />
            Fee Configuration
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            {isEditing ? "Edit Fee Structure" : "Create New Fee Structure"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Define fee breakdown heads, collection frequencies, and map to classes for the active academic session.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col flex-1 min-h-0 overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* Structure Name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Fee Plan Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Primary Classes Fee Plan 2025-26"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Applicable Classes */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <FormLabel className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <span>Applicable Classes</span>
                    {classes.length > 0 && (
                      <span className="text-[11px] font-normal text-muted-foreground">
                        ({watchedClassIds.length} of {classes.length} selected)
                      </span>
                    )}
                  </FormLabel>
                  {classes.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={selectAllClasses}
                        className="text-[11px] font-medium text-primary hover:underline"
                      >
                        Select All
                      </button>
                      <span className="text-muted-foreground/40 text-xs">•</span>
                      <button
                        type="button"
                        onClick={clearAllClasses}
                        className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {isClassesLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div
                        key={i}
                        className="h-9 rounded-lg border border-border-subtle/60 bg-muted/40 animate-pulse"
                      />
                    ))}
                  </div>
                ) : classes.length === 0 ? (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>
                      No classes found for the active academic session. Please make sure classes are configured in your school setup or switch to an active session.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {classes.map((c) => {
                      const selected = watchedClassIds.includes(c._id);
                      return (
                        <button
                          type="button"
                          key={c._id}
                          onClick={() => toggleClass(c._id)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-all flex items-center justify-between gap-1.5 ${
                            selected
                              ? "border-primary bg-primary/10 text-primary font-semibold shadow-2xs"
                              : "border-border-subtle bg-surface hover:border-border text-muted-foreground"
                          }`}
                        >
                          <span className="truncate">{c.class_name}</span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {form.formState.errors.class_ids && (
                  <p className="text-xs text-destructive mt-1">
                    {form.formState.errors.class_ids.message}
                  </p>
                )}
              </div>

              {/* Fee Heads List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <FormLabel className="text-xs font-semibold text-foreground">
                    Fee Heads & Frequency
                  </FormLabel>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5"
                    onClick={() =>
                      append({
                        head_id: `head_${Date.now()}`,
                        name: "",
                        amount: 0,
                        frequency: "monthly",
                      })
                    }
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Head
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-3 rounded-xl border border-border-subtle bg-surface/50"
                    >
                      <div className="flex-1 w-full sm:w-auto">
                        <Input
                          placeholder="Head Name (e.g. Tuition)"
                          className="h-8 text-xs bg-surface"
                          {...form.register(`fee_heads.${index}.name`)}
                        />
                      </div>
                      <div className="w-full sm:w-28">
                        <Input
                          type="number"
                          placeholder="₹ Amount"
                          className="h-8 text-xs bg-surface font-mono"
                          {...form.register(`fee_heads.${index}.amount`)}
                        />
                      </div>
                      <div className="w-full sm:w-32">
                        <Select
                          value={form.watch(`fee_heads.${index}.frequency`)}
                          onValueChange={(val: FeeFrequency) =>
                            form.setValue(`fee_heads.${index}.frequency`, val)
                          }
                        >
                          <SelectTrigger className="h-8 text-xs bg-surface">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="monthly">Monthly (12x)</SelectItem>
                            <SelectItem value="quarterly">Quarterly (4x)</SelectItem>
                            <SelectItem value="annual">Annual (1x)</SelectItem>
                            <SelectItem value="one_time">One Time (1x)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive shrink-0"
                        onClick={() => remove(index)}
                        disabled={fields.length <= 1}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Annual Calculation summary */}
                <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-medium">
                    Calculated Annual Student Total:
                  </span>
                  <span className="text-sm font-bold text-primary font-mono">
                    ₹{calculatedAnnualTotal.toLocaleString("en-IN")} / year
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("fee.structure.upsert")}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending}
                className="min-w-[120px]"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Update Structure"
                ) : (
                  "Create Structure"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
