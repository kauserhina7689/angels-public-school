"use client";

import { useForm } from "react-hook-form";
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
import { useModal, useIsModalOpen, useModalProps } from "@/stores/modal.store";
import { useVoidFeePayment } from "@/features/fees";
import { AlertTriangle, Loader2 } from "lucide-react";

export const voidFormSchema = z.object({
  reason: z.string().min(3, "Cancellation reason is required (min 3 chars)"),
});

export type VoidFormData = z.infer<typeof voidFormSchema>;

export function VoidPaymentModal() {
  const { closeModal } = useModal();
  const isOpen = useIsModalOpen("fee.void");
  const props = useModalProps("fee.void");
  const voidPayment = useVoidFeePayment();

  const form = useForm<VoidFormData>({
    resolver: zodResolver(voidFormSchema),
    defaultValues: { reason: "" },
  });

  if (!props) return null;

  const onSubmit = (data: VoidFormData) => {
    voidPayment.mutate(
      {
        paymentId: props.paymentId,
        input: { reason: data.reason },
      },
      {
        onSuccess: () => {
          closeModal("fee.void");
          form.reset();
        },
      }
    );
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeModal("fee.void");
          form.reset();
        }
      }}
    >
      <DialogContent className="max-w-md w-[95vw] sm:w-full rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-destructive font-semibold text-xs tracking-wide uppercase">
            <AlertTriangle className="w-3.5 h-3.5" />
            Void Transaction
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            Cancel Receipt {props.receiptNo}?
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Voiding ₹{props.amountPaid.toLocaleString("en-IN")} will reverse this collection and restore the student dues.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="p-6 space-y-4">
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Reason for Cancellation
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Cheque bounced / Entered wrong student"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-destructive"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("fee.void")}
                disabled={voidPayment.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={voidPayment.isPending}
                className="min-w-[120px]"
              >
                {voidPayment.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Voiding...
                  </>
                ) : (
                  "Confirm Void"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
