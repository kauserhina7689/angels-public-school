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
  FormDescription,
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
import { Switch } from "@/components/ui/switch";
import { useModal, useIsModalOpen, useModalProps } from "@/stores/modal.store";
import { useSetStudentConcession, useStudentFeeDetails } from "@/features/fees";
import { Loader2, Percent, Calculator, ListPlus } from "lucide-react";

export const concessionFormSchema = z.object({
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.coerce.number().min(0, "Must be at least 0"),
  reason: z.string().min(2, "Reason is required"),
  headOverrides: z.array(
    z.object({
      head_id: z.string(),
      name: z.string(),
      originalAmount: z.number(),
      isExempted: z.boolean(),
      customAmount: z.coerce.number().optional(),
    })
  ).optional(),
});

export type ConcessionFormData = z.infer<typeof concessionFormSchema>;

export function StudentConcessionModal() {
  const { closeModal } = useModal();
  const isOpen = useIsModalOpen("fee.concession");
  const props = useModalProps("fee.concession");
  const setConcession = useSetStudentConcession();

  const { data: feeDetails, isLoading } = useStudentFeeDetails(
    isOpen ? props?.studentId || null : null
  );

  const form = useForm<ConcessionFormData>({
    resolver: zodResolver(concessionFormSchema),
    defaultValues: {
      discountType: "percentage",
      discountValue: 0,
      reason: "",
      headOverrides: [],
    },
  });

  const { fields: headFields } = useFieldArray({
    control: form.control,
    name: "headOverrides",
  });

  useEffect(() => {
    if (!isOpen || !props || !feeDetails) return;

    const concession = feeDetails.concession || props.currentConcession;
    
    // Build initial head overrides from fee structure and existing concession
    const overrides = feeDetails.feeHeads?.map(head => {
      const isExempted = concession?.exemptedHeadIds?.includes(head.head_id) || false;
      const customOverride = concession?.customHeadAmounts?.find(c => c.head_id === head.head_id);
      
      return {
        head_id: head.head_id,
        name: head.name,
        originalAmount: head.amount,
        isExempted,
        customAmount: customOverride ? customOverride.amount : head.amount,
      };
    }) || [];

    form.reset({
      discountType: concession?.discountType || "percentage",
      discountValue: concession?.discountValue || 0,
      reason: concession?.reason || "",
      headOverrides: overrides,
    });
  }, [isOpen, props, feeDetails, form]);

  if (!props) return null;

  const onSubmit = (data: ConcessionFormData) => {
    const exemptedHeadIds: string[] = [];
    const customHeadAmounts: { head_id: string; amount: number }[] = [];

    data.headOverrides?.forEach(override => {
      if (override.isExempted) {
        exemptedHeadIds.push(override.head_id);
      } else if (override.customAmount !== undefined && override.customAmount !== override.originalAmount) {
        customHeadAmounts.push({
          head_id: override.head_id,
          amount: override.customAmount,
        });
      }
    });

    setConcession.mutate(
      {
        studentId: props.studentId,
        discountType: data.discountType,
        discountValue: data.discountValue,
        reason: data.reason,
        exemptedHeadIds,
        customHeadAmounts,
      },
      {
        onSuccess: () => closeModal("fee.concession"),
      }
    );
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeModal("fee.concession");
      }}
    >
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <Percent className="w-3.5 h-3.5" />
            Scholarship & Custom Fees
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            Fee Structure for {props.studentName}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Apply a global discount, or exempt the student from specific fee heads completely.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                
                {/* Global Concession Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Calculator className="w-4 h-4 text-muted-foreground" />
                    Global Concession
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-border-subtle bg-surface/30">
                    <FormField
                      control={form.control}
                      name="discountType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-foreground">
                            Concession Type
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="bg-surface h-10 border-border-subtle">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="percentage">Percentage (%)</SelectItem>
                              <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="discountValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-foreground">
                            {form.watch("discountType") === "percentage"
                              ? "Discount Percentage (%)"
                              : "Discount Amount (₹)"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g. 25"
                              className="bg-surface h-10 font-mono border-border-subtle focus-visible:ring-primary"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="sm:col-span-2">
                      <FormField
                        control={form.control}
                        name="reason"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-semibold text-foreground">
                              Reason / Justification
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g. Sibling discount / Merit scholarship"
                                className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription className="text-[11px] text-muted-foreground">
                              Mandatory if applying any concession or exemption.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                <div className="h-px bg-border-subtle w-full" />

                {/* Individual Fee Head Overrides */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <ListPlus className="w-4 h-4 text-muted-foreground" />
                    Fee Component Exemptions & Overrides
                  </h3>
                  
                  <div className="rounded-xl border border-border-subtle overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-surface/50 border-b border-border-subtle">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-xs text-muted-foreground">Fee Head</th>
                          <th className="px-4 py-3 text-right font-medium text-xs text-muted-foreground">Base Amt</th>
                          <th className="px-4 py-3 text-center font-medium text-xs text-muted-foreground">Exempt (₹0)</th>
                          <th className="px-4 py-3 text-left font-medium text-xs text-muted-foreground">Custom Amt (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle bg-card">
                        {headFields.map((field, index) => {
                          const isExempted = form.watch(`headOverrides.${index}.isExempted`);
                          
                          return (
                            <tr key={field.id} className={isExempted ? "opacity-75 bg-destructive/5" : ""}>
                              <td className="px-4 py-3 font-medium text-foreground">
                                {field.name}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                                ₹{field.originalAmount}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <FormField
                                  control={form.control}
                                  name={`headOverrides.${index}.isExempted`}
                                  render={({ field: switchField }) => (
                                    <FormControl>
                                      <Switch
                                        checked={switchField.value}
                                        onCheckedChange={(val) => {
                                          switchField.onChange(val);
                                          if (val) {
                                            form.setValue(`headOverrides.${index}.customAmount`, 0);
                                          } else {
                                            form.setValue(`headOverrides.${index}.customAmount`, field.originalAmount);
                                          }
                                        }}
                                      />
                                    </FormControl>
                                  )}
                                />
                              </td>
                              <td className="px-4 py-3">
                                <FormField
                                  control={form.control}
                                  name={`headOverrides.${index}.customAmount`}
                                  render={({ field: inputField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          className="h-8 w-28 font-mono text-xs"
                                          disabled={isExempted}
                                          {...inputField}
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              </td>
                            </tr>
                          );
                        })}
                        {headFields.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground text-xs">
                              No fee heads found in this student&apos;s structure.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              <div className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => closeModal("fee.concession")}
                  disabled={setConcession.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={setConcession.isPending}
                  className="min-w-[120px]"
                >
                  {setConcession.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Configuration"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}

