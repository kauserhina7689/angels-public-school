"use client";

import { useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useModal, useIsModalOpen, useModalProps } from "@/stores/modal.store";
import { Printer, Receipt } from "lucide-react";
import { numberToWordsINR } from "@/lib/currency";

export function FeeReceiptModal() {
  const { closeModal } = useModal();
  const isOpen = useIsModalOpen("fee.receipt");
  const receipt = useModalProps("fee.receipt");
  const printRef = useRef<HTMLDivElement>(null);

  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  const words = numberToWordsINR(receipt.amountPaid);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeModal("fee.receipt");
      }}
    >
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-2xl p-0 max-h-[92vh] flex flex-col overflow-hidden print:max-h-none print:overflow-visible print:h-auto print:border-none print:shadow-none">
        <DialogHeader className="p-4 sm:p-6 pb-3 border-b border-border-subtle shrink-0 flex flex-row items-center justify-between print:border-b-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Payment Receipt Voucher
              </DialogTitle>
              <p className="text-xs text-muted-foreground font-mono">{receipt.receiptNo}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-6 print:hidden">
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              onClick={handlePrint}
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </Button>
          </div>
        </DialogHeader>

        {/* Printable receipt card */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 print:p-0 print:overflow-visible print:flex-none">
          <div
            id="printArea"
            ref={printRef}
            className="border border-border rounded-xl p-6 bg-surface shadow-2xs space-y-6 print:border-none print:shadow-none"
          >
            {/* School Header */}
            <div className="text-center pb-4 border-b border-border space-y-1">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground uppercase">
                Global Academy School
              </h2>
              <p className="text-xs text-muted-foreground">
                Affiliated to State Board • Education for Excellence
              </p>
              <div className="inline-block px-2.5 py-0.5 mt-1 rounded bg-primary/10 text-primary font-bold text-[11px] tracking-wider uppercase">
                Fee Payment Receipt
              </div>
            </div>

            {/* Receipt & Student Details Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div>
                  <span className="text-muted-foreground">Receipt No: </span>
                  <span className="font-mono font-bold text-foreground">{receipt.receiptNo}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Student Name: </span>
                  <span className="font-semibold text-foreground">{receipt.studentName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Roll / Reg No: </span>
                  <span className="font-medium text-foreground">{receipt.rollnumber || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Class & Sec: </span>
                  <span className="font-medium text-foreground">{receipt.className}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-right sm:text-left">
                <div>
                  <span className="text-muted-foreground">Payment Date: </span>
                  <span className="font-medium text-foreground">{receipt.paymentDate}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Payment Mode: </span>
                  <span className="font-medium uppercase text-foreground">{receipt.paymentMode}</span>
                </div>
                {receipt.transactionRef && (
                  <div>
                    <span className="text-muted-foreground">Ref / Txn ID: </span>
                    <span className="font-mono text-foreground">{receipt.transactionRef}</span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Status: </span>
                  <span
                    className={`font-semibold capitalize ${
                      receipt.status === "completed" ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {receipt.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Allocated Breakdown Table */}
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface/80 border-b border-border text-muted-foreground font-semibold">
                  <tr>
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Fee Head / Installment Period</th>
                    <th className="py-2 px-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {receipt.allocatedBreakdown && receipt.allocatedBreakdown.length > 0 ? (
                    receipt.allocatedBreakdown.map((item, idx) => (
                      <tr key={idx} className="hover:bg-surface/40">
                        <td className="py-2 px-3 text-muted-foreground">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <span className="font-medium text-foreground">{item.feeHeadName}</span>
                          {item.periodName && (
                            <span className="text-muted-foreground text-[11px] ml-1.5">
                              ({item.periodName})
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-medium text-foreground">
                          ₹{item.amountAllocated.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="py-2 px-3 text-muted-foreground">1</td>
                      <td className="py-2 px-3 font-medium text-foreground">School Tuition / General Fee</td>
                      <td className="py-2 px-3 text-right font-mono font-medium text-foreground">
                        ₹{receipt.amountPaid.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-surface/80 border-t border-border font-bold">
                  <tr>
                    <td colSpan={2} className="py-2.5 px-3 text-right text-foreground">
                      Total Received Amount:
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-sm text-primary font-bold">
                      ₹{receipt.amountPaid.toLocaleString("en-IN")}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* In Words & Remarks */}
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-surface/50 border border-border-subtle">
                <span className="text-muted-foreground">Amount in Words: </span>
                <span className="font-medium text-foreground capitalize">{words}</span>
              </div>
              {receipt.remarks && (
                <div className="p-2.5 rounded-lg bg-surface/50 border border-border-subtle">
                  <span className="text-muted-foreground">Remarks: </span>
                  <span className="font-medium text-foreground">{receipt.remarks}</span>
                </div>
              )}
            </div>

            {/* Footer Signature */}
            <div className="pt-8 flex items-end justify-between text-xs text-muted-foreground">
              <div>
                <p>Generated by: {receipt.collectedByName || "Staff"}</p>
                <p className="text-[10px] text-muted-foreground/80">Computer generated receipt.</p>
              </div>
              <div className="text-center space-y-1">
                <div className="w-32 border-b border-foreground/40 pb-1"></div>
                <p className="font-medium text-foreground">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end print:hidden">
          <Button size="sm" onClick={() => closeModal("fee.receipt")}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
